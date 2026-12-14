<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('bank_accounts')) {
            DB::table('bank_accounts')->where('currency', 'USD')->update(['currency' => 'FRW']);
        }
        if (Schema::hasTable('system_settings')) {
            DB::table('system_settings')->where('setting_key', 'default_currency')->update(['setting_value' => 'FRW']);
            DB::table('system_settings')->where('setting_key', 'approval_threshold')->update(['setting_value' => '10000000.00']);
            DB::table('system_settings')->where('setting_key', 'daily_transfer_limit')->update(['setting_value' => '50000000.00']);
        }
        if (Schema::hasTable('account_types')) {
            DB::table('account_types')->where('code', 'checking')->update([
                'withdrawal_limit' => 5000000.00,
                'maintenance_fee' => 5000.00,
            ]);
            DB::table('account_types')->where('code', 'savings')->update([
                'minimum_balance' => 100000.00,
                'withdrawal_limit' => 2000000.00,
            ]);
            DB::table('account_types')->where('code', 'fixed_deposit')->update([
                'minimum_balance' => 1000000.00,
            ]);
        }
        if (Schema::hasTable('fee_types')) {
            DB::table('fee_types')->where('code', 'monthly_maintenance')->update(['amount' => 5000.00]);
            DB::table('fee_types')->where('code', 'peer_transfer_fee')->update(['amount' => 1500.00]);
            DB::table('fee_types')->where('code', 'withdrawal_fee')->update(['amount' => 2000.00]);
        }
    }

    public function down(): void
    {
        // Data correction migration: no rollback to obsolete USD values.
    }
};
