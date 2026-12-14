<?php

namespace App\Services;

use App\Models\Approval;
use App\Models\BankAccount;
use App\Models\FeeType;
use App\Models\SystemSetting;
use App\Models\Transaction;
use App\Models\User;
use Carbon\Carbon;
use Exception;
use Illuminate\Support\Facades\DB;

class TransferService
{
    /**
     * Process transfer between two bank accounts.
     */
    public static function transfer(
        BankAccount $fromAccount,
        BankAccount $toAccount,
        float $amount,
        string $description,
        User $initiator
    ): Transaction {
        if ($amount <= 0) {
            throw new Exception('Transfer amount must be greater than zero.');
        }

        if ($fromAccount->id === $toAccount->id) {
            throw new Exception('Source and destination accounts cannot be the same.');
        }

        $isInternal = ($fromAccount->user_id === $toAccount->user_id);
        $txType = $isInternal ? 'internal_transfer' : 'peer_transfer';

        return DB::transaction(function () use (
            $fromAccount,
            $toAccount,
            $amount,
            $description,
            $initiator,
            $isInternal,
            $txType
        ) {
            $lockedAccounts = BankAccount::whereIn('id', [$fromAccount->id, $toAccount->id])
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');
            $lockedFrom = $lockedAccounts->get($fromAccount->id);
            $lockedTo = $lockedAccounts->get($toAccount->id);

            if (! $lockedFrom || ! $lockedTo) {
                throw new Exception('Source or destination account no longer exists.');
            }

            if ($lockedFrom->status !== 'active') {
                throw new Exception("Source account {$lockedFrom->account_number} is {$lockedFrom->status}. Transfers are disabled.");
            }
            if ($lockedTo->status !== 'active') {
                throw new Exception("Destination account {$lockedTo->account_number} is {$lockedTo->status}. Cannot receive transfers.");
            }

            if (
                $lockedFrom->account_type === 'fixed_deposit'
                && $lockedFrom->maturity_date
                && Carbon::now()->lt($lockedFrom->maturity_date)
            ) {
                throw new Exception('Fixed Deposit account has not reached maturity date yet. Funds cannot be transferred.');
            }

            if (! $initiator->isAdmin() && ! $initiator->isInstructor() && $lockedFrom->user_id !== $initiator->id) {
                throw new Exception('Unauthorized: You do not own the source account.');
            }

            $dailyLimit = (float) SystemSetting::get('daily_transfer_limit', 50000000.00);
            $transferredToday = (float) Transaction::where('from_account_id', $lockedFrom->id)
                ->whereDate('created_at', Carbon::today())
                ->whereIn('status', ['completed', 'requires_approval'])
                ->sum('amount');
            if (($transferredToday + $amount) > $dailyLimit) {
                throw new Exception("Daily transfer limit of FRW {$dailyLimit} exceeded. Today's cumulative transfers: FRW {$transferredToday}.");
            }

            $approvalThreshold = (float) SystemSetting::get('approval_threshold', 10000000.00);
            $requiresApproval = $amount > $approvalThreshold;
            $minBalance = (float) ($lockedFrom->accountType->minimum_balance ?? 0.00);
            if (($lockedFrom->balance - $amount) < $minBalance) {
                throw new Exception("Insufficient funds in account {$lockedFrom->account_number}. Available: FRW {$lockedFrom->balance}. Minimum required: FRW {$minBalance}.");
            }

            $feeAmount = 0.00;
            if (! $isInternal) {
                $peerFeeSetting = FeeType::where('code', 'peer_transfer_fee')->where('status', 'active')->first();
                if ($peerFeeSetting) {
                    $feeAmount = (float) $peerFeeSetting->amount;
                }
            }

            $totalDeduction = $amount + $feeAmount;
            if (($lockedFrom->balance - $totalDeduction) < $minBalance) {
                throw new Exception("Insufficient funds to cover transfer amount (FRW {$amount}) plus service fee (FRW {$feeAmount}).");
            }

            $ref = TransactionService::generateReference($requiresApproval ? 'TXN-HIGH' : 'TRF');

            $tx = Transaction::create([
                'reference' => $ref,
                'from_account_id' => $lockedFrom->id,
                'to_account_id' => $lockedTo->id,
                'transaction_type' => $txType,
                'amount' => $amount,
                'fee_amount' => $feeAmount,
                'description' => $description,
                'status' => $requiresApproval ? 'requires_approval' : 'completed',
                'requires_approval' => $requiresApproval,
                'initiated_by' => $initiator->id,
            ]);

            // If high value, queue for approval without debiting accounts yet
            if ($requiresApproval) {
                Approval::create([
                    'transaction_id' => $tx->id,
                    'approval_level' => 1,
                    'status' => 'pending',
                    'notes' => "High-value transfer of FRW {$amount} exceeds threshold of FRW {$approvalThreshold}. Pending review.",
                ]);

                AuditLogService::log(
                    'TRANSFER_QUEUED_APPROVAL',
                    "High-value transfer of FRW {$amount} queued for administrative review. Ref: {$ref}",
                    'Transaction',
                    $tx->id,
                    ['from' => $lockedFrom->account_number, 'to' => $lockedTo->account_number, 'amount' => $amount],
                    $initiator->id
                );

                NotificationService::send(
                    $initiator->id,
                    'Transfer Under Review',
                    "Your transfer of FRW {$amount} to {$lockedTo->account_number} exceeds FRW {$approvalThreshold} and is pending instructor/admin approval.",
                    'warning',
                    ['transaction_id' => $tx->id, 'reference' => $ref]
                );

                return $tx;
            }

            // Otherwise, execute transfer immediately!
            $lockedFrom->balance -= ($amount + $feeAmount);
            $lockedFrom->save();

            $lockedTo->balance += $amount;
            $lockedTo->save();

            // Balanced Double-Entry Postings:
            // 1. Source Account: DEBIT ($amount)
            // 2. Destination Account: CREDIT ($amount)
            $entries = [
                [
                    'account_id' => $lockedFrom->id,
                    'entry_type' => 'debit',
                    'debit' => $amount,
                    'credit' => 0.00,
                    'balance_after' => $lockedFrom->balance + $feeAmount, // balance before fee
                ],
                [
                    'account_id' => $lockedTo->id,
                    'entry_type' => 'credit',
                    'debit' => 0.00,
                    'credit' => $amount,
                    'balance_after' => $lockedTo->balance,
                ],
            ];

            // If fee applies, post fee entries as well:
            // Source account DEBIT ($fee), Bank Fee Revenue (Account = null) CREDIT ($fee)
            if ($feeAmount > 0) {
                $entries[] = [
                    'account_id' => $lockedFrom->id,
                    'entry_type' => 'debit',
                    'debit' => $feeAmount,
                    'credit' => 0.00,
                    'balance_after' => $lockedFrom->balance,
                ];
                $entries[] = [
                    'account_id' => null, // bank revenue
                    'entry_type' => 'credit',
                    'debit' => 0.00,
                    'credit' => $feeAmount,
                    'balance_after' => $feeAmount,
                ];
            }

            LedgerService::postEntries($tx, $entries);

            AuditLogService::log(
                'TRANSFER_COMPLETED',
                "Transfer of FRW {$amount} processed from {$lockedFrom->account_number} to {$lockedTo->account_number}. Ref: {$ref}",
                'Transaction',
                $tx->id,
                ['from' => $lockedFrom->account_number, 'to' => $lockedTo->account_number, 'amount' => $amount],
                $initiator->id
            );

            // Notify Sender
            NotificationService::send(
                $initiator->id,
                'Transfer Successful',
                "Transferred FRW {$amount} from {$lockedFrom->account_number} to {$lockedTo->account_number}. Reference: {$ref}.",
                'success',
                ['transaction_id' => $tx->id, 'reference' => $ref]
            );

            // Notify Recipient if peer transfer
            if (! $isInternal) {
                NotificationService::send(
                    $lockedTo->user_id,
                    'Incoming Transfer Received',
                    "You received FRW {$amount} from {$initiator->name} ({$lockedFrom->account_number}) into account {$lockedTo->account_number}.",
                    'success',
                    ['transaction_id' => $tx->id, 'reference' => $ref]
                );
            }

            return $tx;
        });
    }
}
