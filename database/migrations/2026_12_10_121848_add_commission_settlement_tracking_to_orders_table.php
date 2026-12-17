<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->string('platform_commission_status', 20)
                ->default('not_due')
                ->after('platform_fee');
            $table->timestamp('platform_commission_paid_at')->nullable()->after('platform_commission_status');
            $table->text('dispute_reason')->nullable()->after('buyer_notes');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn([
                'platform_commission_status',
                'platform_commission_paid_at',
                'dispute_reason',
            ]);
        });
    }
};
