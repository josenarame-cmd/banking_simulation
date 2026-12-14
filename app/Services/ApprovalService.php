<?php

namespace App\Services;

use App\Models\Approval;
use App\Models\BankAccount;
use App\Models\Transaction;
use App\Models\User;
use Exception;
use Illuminate\Support\Facades\DB;

class ApprovalService
{
    /**
     * Approve a high-value transaction.
     */
    public static function approve(Approval $approval, User $approver, ?string $notes = null): Transaction
    {
        if (! $approver->isAdmin() && ! $approver->isInstructor()) {
            throw new Exception('Unauthorized: Only administrators or instructors can review high-value transactions.');
        }

        $failureMessage = null;
        $transaction = DB::transaction(function () use ($approval, $approver, $notes, &$failureMessage) {
            $lockedApproval = Approval::whereKey($approval->id)->lockForUpdate()->firstOrFail();
            $tx = Transaction::whereKey($lockedApproval->transaction_id)->lockForUpdate()->firstOrFail();

            if ($tx->status !== 'requires_approval' || $lockedApproval->status !== 'pending') {
                throw new Exception("Transaction {$tx->reference} is not currently awaiting approval.");
            }

            if ((int) $tx->initiated_by === (int) $approver->id) {
                throw new Exception('Separation of duties violation: You cannot approve a transaction that you initiated.');
            }

            $accountIds = [$tx->from_account_id, $tx->to_account_id];
            sort($accountIds);
            $accounts = BankAccount::whereIn('id', $accountIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');
            $fromAccount = $accounts->get($tx->from_account_id);
            $toAccount = $accounts->get($tx->to_account_id);

            if (! $fromAccount || ! $toAccount) {
                throw new Exception('Source or destination account no longer exists.');
            }

            $totalDeduction = $tx->amount + $tx->fee_amount;
            $minBalance = (float) ($fromAccount->accountType->minimum_balance ?? 0.00);

            if (
                $fromAccount->status !== 'active'
                || $toAccount->status !== 'active'
                || ($fromAccount->balance - $totalDeduction) < $minBalance
            ) {
                $failureMessage = 'The transfer cannot be approved because an account is inactive or funds are insufficient.';
                $lockedApproval->update([
                    'approver_id' => $approver->id,
                    'status' => 'rejected',
                    'notes' => $failureMessage,
                    'decided_at' => now(),
                ]);
                $tx->update(['status' => 'failed']);

                AuditLogService::log(
                    'TRANSACTION_AUTO_REJECTED',
                    "Transaction {$tx->reference} failed approval-time account validation.",
                    'Transaction',
                    $tx->id,
                    ['reason' => $failureMessage],
                    $approver->id
                );

                NotificationService::send(
                    $tx->initiated_by,
                    'Transfer Failed',
                    "Your high-value transfer of FRW {$tx->amount} could not be approved: {$failureMessage}",
                    'danger',
                    ['transaction_id' => $tx->id]
                );

                return $tx->fresh();
            }

            // Execute the approved transfer!
            $fromAccount->balance -= $totalDeduction;
            $fromAccount->save();

            $toAccount->balance += $tx->amount;
            $toAccount->save();

            // Post double-entry records
            $entries = [
                [
                    'account_id' => $fromAccount->id,
                    'entry_type' => 'debit',
                    'debit' => $tx->amount,
                    'credit' => 0.00,
                    'balance_after' => $fromAccount->balance + $tx->fee_amount,
                ],
                [
                    'account_id' => $toAccount->id,
                    'entry_type' => 'credit',
                    'debit' => 0.00,
                    'credit' => $tx->amount,
                    'balance_after' => $toAccount->balance,
                ],
            ];

            if ($tx->fee_amount > 0) {
                $entries[] = [
                    'account_id' => $fromAccount->id,
                    'entry_type' => 'debit',
                    'debit' => $tx->fee_amount,
                    'credit' => 0.00,
                    'balance_after' => $fromAccount->balance,
                ];
                $entries[] = [
                    'account_id' => null,
                    'entry_type' => 'credit',
                    'debit' => 0.00,
                    'credit' => $tx->fee_amount,
                    'balance_after' => $tx->fee_amount,
                ];
            }

            LedgerService::postEntries($tx, $entries);

            // Update approval and transaction status
            $lockedApproval->update([
                'approver_id' => $approver->id,
                'status' => 'approved',
                'notes' => $notes ?: 'Approved by authorized officer.',
                'decided_at' => now(),
            ]);

            $tx->update(['status' => 'completed']);

            AuditLogService::log(
                'TRANSACTION_APPROVED',
                "Transaction {$tx->reference} of FRW {$tx->amount} approved by {$approver->name}.",
                'Transaction',
                $tx->id,
                ['approved_by' => $approver->name, 'notes' => $notes],
                $approver->id
            );

            NotificationService::send(
                $tx->initiated_by,
                'High-Value Transfer Approved',
                "Your transfer of FRW {$tx->amount} (Ref: {$tx->reference}) has been approved and successfully executed.",
                'success',
                ['transaction_id' => $tx->id, 'reference' => $tx->reference]
            );

            NotificationService::send(
                $toAccount->user_id,
                'Incoming Funds Received',
                "You received FRW {$tx->amount} into {$toAccount->account_number} (Ref: {$tx->reference}).",
                'success',
                ['transaction_id' => $tx->id, 'reference' => $tx->reference]
            );

            return $tx;
        });

        if ($failureMessage !== null) {
            throw new Exception($failureMessage);
        }

        return $transaction;
    }

    /**
     * Reject a high-value transaction.
     */
    public static function reject(Approval $approval, User $approver, string $reason): Transaction
    {
        if (! $approver->isAdmin() && ! $approver->isInstructor()) {
            throw new Exception('Unauthorized: Only administrators or instructors can reject high-value transactions.');
        }

        return DB::transaction(function () use ($approval, $approver, $reason) {
            $lockedApproval = Approval::whereKey($approval->id)->lockForUpdate()->firstOrFail();
            $tx = Transaction::whereKey($lockedApproval->transaction_id)->lockForUpdate()->firstOrFail();

            if ($tx->status !== 'requires_approval' || $lockedApproval->status !== 'pending') {
                throw new Exception("Transaction {$tx->reference} is not awaiting approval.");
            }

            if ((int) $tx->initiated_by === (int) $approver->id) {
                throw new Exception('Separation of duties: You cannot review a transaction that you initiated.');
            }

            $lockedApproval->update([
                'approver_id' => $approver->id,
                'status' => 'rejected',
                'notes' => $reason,
                'decided_at' => now(),
            ]);
            $tx->update(['status' => 'rejected']);

            AuditLogService::log(
                'TRANSACTION_REJECTED',
                "Transaction {$tx->reference} rejected by {$approver->name}. Reason: {$reason}",
                'Transaction',
                $tx->id,
                ['reason' => $reason],
                $approver->id
            );

            NotificationService::send(
                $tx->initiated_by,
                'Transfer Request Rejected',
                "Your transfer request of FRW {$tx->amount} (Ref: {$tx->reference}) was rejected. Reason: {$reason}",
                'danger',
                ['transaction_id' => $tx->id]
            );

            return $tx;
        });
    }
}
