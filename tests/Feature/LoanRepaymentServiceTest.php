<?php

namespace Tests\Feature;

use App\Models\AccountType;
use App\Models\BankAccount;
use App\Models\Loan;
use App\Models\LoanRepayment;
use App\Models\LoanSchedule;
use App\Models\Transaction;
use App\Models\User;
use App\Services\LoanService;
use Exception;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LoanRepaymentServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_repayment_cannot_exceed_outstanding_balance(): void
    {
        [$user, $loan, $account] = $this->createActiveLoan(500, 100);

        try {
            LoanService::processRepayment($loan, 100.01, $user);
            $this->fail('A repayment greater than the outstanding balance should be rejected.');
        } catch (Exception $exception) {
            $this->assertStringContainsString('exceeds the outstanding loan balance', $exception->getMessage());
        }

        $this->assertSame(500.0, (float) $account->fresh()->balance);
        $this->assertSame(100.0, (float) $loan->fresh()->remaining_balance);
        $this->assertSame(0, Transaction::count());
        $this->assertSame(0, LoanRepayment::count());
    }

    public function test_sub_cent_repayment_is_rejected(): void
    {
        [$user, $loan] = $this->createActiveLoan(500, 100);

        try {
            LoanService::processRepayment($loan, 0.001, $user);
            $this->fail('A repayment that rounds to zero should be rejected.');
        } catch (Exception $exception) {
            $this->assertSame('Repayment amount must be greater than zero.', $exception->getMessage());
        }

        $this->assertSame(0, Transaction::count());
    }

    public function test_overdue_installment_can_be_repaid_and_ledger_remains_balanced(): void
    {
        [$user, $loan, $account, $schedule] = $this->createActiveLoan(500, 200, 'overdue');

        $repayment = LoanService::processRepayment($loan, 200, $user);

        $this->assertSame(300.0, (float) $account->fresh()->balance);
        $this->assertSame(0.0, (float) $loan->fresh()->remaining_balance);
        $this->assertSame('completed', $loan->fresh()->status);
        $this->assertSame('paid', $schedule->fresh()->status);
        $this->assertSame(150.0, (float) $repayment->principal_paid);
        $this->assertSame(50.0, (float) $repayment->interest_paid);
        $this->assertSame(
            (float) $repayment->transaction->ledgerEntries()->sum('debit'),
            (float) $repayment->transaction->ledgerEntries()->sum('credit')
        );
    }

    public function test_customer_cannot_repay_another_users_loan(): void
    {
        [, $loan] = $this->createActiveLoan(500, 100);
        $otherUser = User::factory()->create(['role' => 'customer']);

        try {
            LoanService::processRepayment($loan, 50, $otherUser);
            $this->fail('A different customer should not repay this loan.');
        } catch (Exception $exception) {
            $this->assertSame('Unauthorized to repay this loan.', $exception->getMessage());
        }

        $this->assertSame(100.0, (float) $loan->fresh()->remaining_balance);
    }

    private function createActiveLoan(float $accountBalance, float $outstanding, string $scheduleStatus = 'pending'): array
    {
        $user = User::factory()->create(['role' => 'customer']);
        $type = AccountType::create([
            'name' => 'Checking',
            'code' => 'checking',
            'minimum_balance' => 0,
            'status' => 'active',
        ]);
        $account = BankAccount::create([
            'user_id' => $user->id,
            'account_type_id' => $type->id,
            'account_number' => 'CHK-LOAN-0001',
            'account_name' => 'Loan account',
            'account_type' => 'checking',
            'balance' => $accountBalance,
            'status' => 'active',
        ]);
        $loan = Loan::create([
            'user_id' => $user->id,
            'account_id' => $account->id,
            'principal_amount' => 150,
            'interest_rate' => 10,
            'term_months' => 1,
            'repayment_frequency' => 'monthly',
            'total_payable' => $outstanding,
            'total_paid' => 0,
            'remaining_balance' => $outstanding,
            'status' => 'active',
        ]);
        $schedule = LoanSchedule::create([
            'loan_id' => $loan->id,
            'installment_number' => 1,
            'due_date' => now()->toDateString(),
            'principal_amount' => round($outstanding * 0.75, 2),
            'interest_amount' => round($outstanding * 0.25, 2),
            'total_amount' => $outstanding,
            'paid_amount' => 0,
            'status' => $scheduleStatus,
        ]);

        return [$user, $loan, $account, $schedule];
    }
}
