<?php

namespace Tests\Feature;

use App\Models\AccountType;
use App\Models\Approval;
use App\Models\BankAccount;
use App\Models\LedgerEntry;
use App\Models\Loan;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminDecisionEndpointsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_approve_loan_and_disburse_funds_through_api(): void
    {
        [$admin, $loan, $account] = $this->createPendingLoan();

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/loans/{$loan->id}/approve", ['notes' => 'Verified']);

        $this->assertSame(200, $response->status(), $response->getContent());
        $response
            ->assertJsonPath('loan.status', 'active');

        $this->assertSame(1250.0, (float) $account->fresh()->balance);
        $this->assertSame(2, $loan->schedules()->count());
        $this->assertSame('loan_disbursement', Transaction::query()->value('transaction_type'));
        $this->assertSame(1000.0, (float) LedgerEntry::query()->sum('credit'));

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/loans/{$loan->id}/approve", ['notes' => 'Duplicate'])
            ->assertUnprocessable();
        $this->assertSame(1250.0, (float) $account->fresh()->balance);
        $this->assertSame(1, Transaction::count());
    }

    public function test_admin_can_reject_loan_through_api(): void
    {
        [$admin, $loan] = $this->createPendingLoan();

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/loans/{$loan->id}/reject", ['reason' => 'Incomplete documentation']);

        $response->assertOk()
            ->assertJsonPath('loan.status', 'rejected')
            ->assertJsonPath('loan.rejection_reason', 'Incomplete documentation');

        $this->assertNotNull($loan->fresh()->rejected_at);
        $this->assertSame(0, Transaction::count());
    }

    public function test_admin_can_approve_high_value_transfer_through_api(): void
    {
        [$admin, $approval, $transaction, $source, $destination] = $this->createPendingTransfer();

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/approvals/{$approval->id}/approve", ['notes' => 'Verified']);

        $response->assertOk();
        $this->assertSame('approved', $approval->fresh()->status);
        $this->assertSame('completed', $transaction->fresh()->status);
        $this->assertSame(10000000.0, (float) $source->fresh()->balance);
        $this->assertSame(10000000.0, (float) $destination->fresh()->balance);
    }

    public function test_admin_can_reject_high_value_transfer_through_api(): void
    {
        [$admin, $approval, $transaction, $source] = $this->createPendingTransfer();

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/approvals/{$approval->id}/reject", ['reason' => 'Risk review failed']);

        $response->assertOk();
        $this->assertSame('rejected', $approval->fresh()->status);
        $this->assertSame('rejected', $transaction->fresh()->status);
        $this->assertSame(20000000.0, (float) $source->fresh()->balance);
    }

    private function createPendingLoan(): array
    {
        $admin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
        $customer = User::factory()->create(['role' => 'customer']);
        $account = $this->createAccount($customer, 'LOAN-APPROVAL-ACCOUNT', 250);
        $loan = Loan::create([
            'user_id' => $customer->id,
            'account_id' => $account->id,
            'principal_amount' => 1000,
            'interest_rate' => 10,
            'term_months' => 2,
            'repayment_frequency' => 'monthly',
            'total_payable' => 1016.67,
            'total_paid' => 0,
            'remaining_balance' => 1016.67,
            'purpose' => 'Education',
            'status' => 'pending',
            'requested_at' => now(),
        ]);

        return [$admin, $loan, $account];
    }

    private function createPendingTransfer(): array
    {
        $admin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
        $customer = User::factory()->create(['role' => 'customer']);
        $recipient = User::factory()->create(['role' => 'customer']);
        $source = $this->createAccount($customer, 'TRANSFER-APPROVAL-SOURCE', 20000000);
        $destination = $this->createAccount($recipient, 'TRANSFER-APPROVAL-DEST', 0);
        $transaction = Transaction::create([
            'reference' => 'ADMIN-DECISION-TEST',
            'from_account_id' => $source->id,
            'to_account_id' => $destination->id,
            'transaction_type' => 'peer_transfer',
            'amount' => 10000000,
            'fee_amount' => 0,
            'status' => 'requires_approval',
            'requires_approval' => true,
            'initiated_by' => $customer->id,
        ]);
        $approval = Approval::create([
            'transaction_id' => $transaction->id,
            'approval_level' => 1,
            'status' => 'pending',
        ]);

        return [$admin, $approval, $transaction, $source, $destination];
    }

    private function createAccount(User $user, string $number, float $balance): BankAccount
    {
        $accountType = AccountType::query()->first() ?? AccountType::create([
            'name' => 'Checking',
            'code' => 'checking',
            'minimum_balance' => 0,
            'status' => 'active',
        ]);

        return BankAccount::create([
            'user_id' => $user->id,
            'account_type_id' => $accountType->id,
            'account_number' => $number,
            'account_name' => 'Test account',
            'account_type' => 'checking',
            'balance' => $balance,
            'status' => 'active',
        ]);
    }
}
