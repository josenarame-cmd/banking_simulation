<?php

namespace Tests\Feature;

use App\Models\AccountType;
use App\Models\Approval;
use App\Models\BankAccount;
use App\Models\LedgerEntry;
use App\Models\Transaction;
use App\Models\User;
use App\Services\ApprovalService;
use Exception;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApprovalServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_approval_persists_auto_rejection_when_funds_are_no_longer_available(): void
    {
        [, $admin, $approval, $transaction] = $this->createPendingApproval(100, 300);

        try {
            ApprovalService::approve($approval, $admin);
            $this->fail('The approval should be rejected when the source balance is insufficient.');
        } catch (Exception $exception) {
            $this->assertStringContainsString('cannot be approved', $exception->getMessage());
        }

        $this->assertSame('rejected', $approval->fresh()->status);
        $this->assertSame('failed', $transaction->fresh()->status);
        $this->assertSame(0, LedgerEntry::count());
    }

    public function test_approval_posts_the_transfer_once_and_records_the_decision(): void
    {
        [, $admin, $approval, $transaction, $source, $destination] = $this->createPendingApproval(1000, 300);

        ApprovalService::approve($approval, $admin, 'Verified for training');

        $this->assertSame('approved', $approval->fresh()->status);
        $this->assertSame('completed', $transaction->fresh()->status);
        $this->assertSame(700.0, (float) $source->fresh()->balance);
        $this->assertSame(300.0, (float) $destination->fresh()->balance);
        $this->assertSame(300.0, (float) $transaction->ledgerEntries()->sum('debit'));
        $this->assertSame(300.0, (float) $transaction->ledgerEntries()->sum('credit'));
    }

    public function test_initiator_cannot_approve_their_own_transfer(): void
    {
        [$customer, , $approval, $transaction] = $this->createPendingApproval(1000, 300, true);

        try {
            ApprovalService::approve($approval, $customer);
            $this->fail('The initiator must not approve their own transfer.');
        } catch (Exception $exception) {
            $this->assertStringContainsString('cannot approve a transaction that you initiated', $exception->getMessage());
        }

        $this->assertSame('pending', $approval->fresh()->status);
        $this->assertSame('requires_approval', $transaction->fresh()->status);
    }

    private function createPendingApproval(float $balance, float $amount, bool $customerIsAdmin = false): array
    {
        $customer = User::factory()->create(['role' => $customerIsAdmin ? 'admin' : 'customer']);
        $recipient = User::factory()->create(['role' => 'customer']);
        $admin = $customerIsAdmin ? $customer : User::factory()->create(['role' => 'admin']);
        $type = AccountType::create([
            'name' => 'Checking',
            'code' => 'checking',
            'minimum_balance' => 0,
            'status' => 'active',
        ]);
        $source = BankAccount::create([
            'user_id' => $customer->id,
            'account_type_id' => $type->id,
            'account_number' => 'CHK-APP-SRC',
            'account_name' => 'Source',
            'account_type' => 'checking',
            'balance' => $balance,
            'status' => 'active',
        ]);
        $destination = BankAccount::create([
            'user_id' => $recipient->id,
            'account_type_id' => $type->id,
            'account_number' => 'CHK-APP-DST',
            'account_name' => 'Destination',
            'account_type' => 'checking',
            'balance' => 0,
            'status' => 'active',
        ]);
        $transaction = Transaction::create([
            'reference' => 'APPROVAL-TEST',
            'from_account_id' => $source->id,
            'to_account_id' => $destination->id,
            'transaction_type' => 'peer_transfer',
            'amount' => $amount,
            'status' => 'requires_approval',
            'requires_approval' => true,
            'initiated_by' => $customer->id,
        ]);
        $approval = Approval::create([
            'transaction_id' => $transaction->id,
            'approval_level' => 1,
            'status' => 'pending',
        ]);

        return [$customer, $admin, $approval, $transaction, $source, $destination];
    }
}
