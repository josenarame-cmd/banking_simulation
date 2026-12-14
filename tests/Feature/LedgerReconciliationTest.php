<?php

namespace Tests\Feature;

use App\Models\Transaction;
use App\Models\User;
use App\Services\LedgerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class LedgerReconciliationTest extends TestCase
{
    use RefreshDatabase;

    public function test_date_range_reconciliation_ignores_unbalanced_transactions_outside_the_period(): void
    {
        $user = User::factory()->create();
        $inPeriod = $this->createTransaction($user, 'IN-PERIOD');
        $outsidePeriod = $this->createTransaction($user, 'OUTSIDE-PERIOD');

        $this->createEntry($inPeriod, 'debit', 100, 0, '2026-01-15 12:00:00');
        $this->createEntry($inPeriod, 'credit', 0, 100, '2026-01-15 12:00:00');
        $this->createEntry($outsidePeriod, 'debit', 5, 0, '2025-12-31 12:00:00');

        $result = LedgerService::reconcileDateRange('2026-01-01', '2026-01-31');

        $this->assertTrue($result['is_balanced']);
        $this->assertSame(100.0, $result['total_debits']);
        $this->assertSame(100.0, $result['total_credits']);
        $this->assertSame([], $result['unbalanced_transaction_ids']);
    }

    private function createTransaction(User $user, string $reference): Transaction
    {
        return Transaction::create([
            'reference' => $reference,
            'transaction_type' => 'deposit',
            'amount' => 100,
            'status' => 'completed',
            'initiated_by' => $user->id,
        ]);
    }

    private function createEntry(
        Transaction $transaction,
        string $type,
        float $debit,
        float $credit,
        string $createdAt
    ): void {
        DB::table('ledger_entries')->insert([
            'transaction_id' => $transaction->id,
            'entry_type' => $type,
            'debit' => $debit,
            'credit' => $credit,
            'balance_after' => $debit ?: $credit,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ]);
    }
}
