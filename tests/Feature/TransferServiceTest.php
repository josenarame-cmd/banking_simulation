<?php

namespace Tests\Feature;

use App\Models\AccountType;
use App\Models\BankAccount;
use App\Models\LedgerEntry;
use App\Models\Transaction;
use App\Models\User;
use App\Services\TransferService;
use Exception;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransferServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_transfer_posts_balanced_ledger_entries_and_updates_both_balances(): void
    {
        [$sender, $source, , $destination] = $this->createAccounts(1000, 200);

        $transaction = TransferService::transfer($source, $destination, 300, 'Test transfer', $sender);

        $this->assertSame('completed', $transaction->status);
        $this->assertSame(700.0, (float) $source->fresh()->balance);
        $this->assertSame(500.0, (float) $destination->fresh()->balance);
        $this->assertSame(300.0, (float) $transaction->ledgerEntries()->sum('debit'));
        $this->assertSame(300.0, (float) $transaction->ledgerEntries()->sum('credit'));
    }

    public function test_transfer_rechecks_the_locked_balance_before_debiting(): void
    {
        [$sender, $source, , $destination] = $this->createAccounts(100, 0);
        BankAccount::whereKey($source->id)->update(['balance' => 50]);

        try {
            TransferService::transfer($source, $destination, 80, 'Stale balance transfer', $sender);
            $this->fail('A transfer exceeding the current balance should be rejected.');
        } catch (Exception $exception) {
            $this->assertStringContainsString('Insufficient funds', $exception->getMessage());
        }

        $this->assertSame(50.0, (float) $source->fresh()->balance);
        $this->assertSame(0, Transaction::count());
        $this->assertSame(0, LedgerEntry::count());
    }

    private function createAccounts(float $sourceBalance, float $destinationBalance): array
    {
        $sender = User::factory()->create(['role' => 'customer']);
        $recipient = User::factory()->create(['role' => 'customer']);
        $type = AccountType::create([
            'name' => 'Checking',
            'code' => 'checking',
            'minimum_balance' => 0,
            'status' => 'active',
        ]);
        $source = BankAccount::create([
            'user_id' => $sender->id,
            'account_type_id' => $type->id,
            'account_number' => 'CHK-SRC-0001',
            'account_name' => 'Source',
            'account_type' => 'checking',
            'balance' => $sourceBalance,
            'status' => 'active',
        ]);
        $destination = BankAccount::create([
            'user_id' => $recipient->id,
            'account_type_id' => $type->id,
            'account_number' => 'CHK-DST-0001',
            'account_name' => 'Destination',
            'account_type' => 'checking',
            'balance' => $destinationBalance,
            'status' => 'active',
        ]);

        return [$sender, $source, $recipient, $destination];
    }
}
