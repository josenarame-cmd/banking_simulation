<?php

namespace Tests\Feature;

use App\Models\AccountType;
use App\Models\BankAccount;
use App\Models\ScheduledTransfer;
use App\Models\Transaction;
use App\Models\User;
use App\Services\ScheduledTransferService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ScheduledTransferRetryTest extends TestCase
{
    use RefreshDatabase;

    public function test_failed_occurrence_is_logged_and_not_retried_until_next_schedule_date(): void
    {
        $user = User::factory()->create();
        $type = AccountType::create([
            'name' => 'Checking',
            'code' => 'checking',
            'minimum_balance' => 0,
            'status' => 'active',
        ]);
        $from = BankAccount::create([
            'user_id' => $user->id,
            'account_type_id' => $type->id,
            'account_number' => 'CHK-SRC-0001',
            'account_name' => 'Source',
            'account_type' => 'checking',
            'balance' => 1000,
            'status' => 'blocked',
        ]);
        $to = BankAccount::create([
            'user_id' => $user->id,
            'account_type_id' => $type->id,
            'account_number' => 'CHK-DST-0001',
            'account_name' => 'Destination',
            'account_type' => 'checking',
            'balance' => 0,
            'status' => 'active',
        ]);
        $scheduledAt = Carbon::now()->subHours(2);
        $schedule = ScheduledTransfer::create([
            'user_id' => $user->id,
            'from_account_id' => $from->id,
            'to_account_id' => $to->id,
            'amount' => 100,
            'frequency' => 'daily',
            'start_date' => $scheduledAt->toDateString(),
            'next_run_at' => $scheduledAt,
            'status' => 'active',
        ]);

        $firstRun = ScheduledTransferService::processDueSchedules();
        $schedule->refresh();
        $secondRun = ScheduledTransferService::processDueSchedules();

        $this->assertSame(1, $firstRun['failed']);
        $this->assertSame(0, $secondRun['total_due']);
        $this->assertSame(1, $schedule->logs()->where('status', 'failed')->count());
        $this->assertTrue($schedule->next_run_at->isFuture());
    }

    public function test_monthly_schedule_does_not_overflow_into_a_later_month(): void
    {
        $nextRun = ScheduledTransferService::calculateNextRun(
            'monthly',
            Carbon::create(2026, 1, 31, 9, 0)
        );

        $this->assertSame('2026-02-28 09:00:00', $nextRun->format('Y-m-d H:i:s'));
    }

    public function test_successful_occurrence_is_processed_only_once(): void
    {
        $user = User::factory()->create();
        $type = AccountType::create([
            'name' => 'Checking',
            'code' => 'checking',
            'minimum_balance' => 0,
            'status' => 'active',
        ]);
        $from = BankAccount::create([
            'user_id' => $user->id,
            'account_type_id' => $type->id,
            'account_number' => 'CHK-SRC-0002',
            'account_name' => 'Source',
            'account_type' => 'checking',
            'balance' => 1000,
            'status' => 'active',
        ]);
        $to = BankAccount::create([
            'user_id' => $user->id,
            'account_type_id' => $type->id,
            'account_number' => 'CHK-DST-0002',
            'account_name' => 'Destination',
            'account_type' => 'checking',
            'balance' => 0,
            'status' => 'active',
        ]);
        $schedule = ScheduledTransfer::create([
            'user_id' => $user->id,
            'from_account_id' => $from->id,
            'to_account_id' => $to->id,
            'amount' => 100,
            'frequency' => 'daily',
            'start_date' => Carbon::today()->toDateString(),
            'next_run_at' => Carbon::now()->subHour(),
            'status' => 'active',
        ]);

        $firstRun = ScheduledTransferService::processDueSchedules();
        $secondRun = ScheduledTransferService::processDueSchedules();

        $this->assertSame(1, $firstRun['executed']);
        $this->assertSame(0, $secondRun['total_due']);
        $this->assertSame(1, Transaction::count());
        $this->assertSame(1, $schedule->logs()->where('status', 'success')->count());
        $this->assertSame(900.0, (float) $from->fresh()->balance);
        $this->assertSame(100.0, (float) $to->fresh()->balance);
    }
}
