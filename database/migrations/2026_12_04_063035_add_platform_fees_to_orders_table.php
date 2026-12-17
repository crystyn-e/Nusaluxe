<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('orders')) {
            Schema::table('orders', function (Blueprint $table) {
                if (!Schema::hasColumn('orders', 'service_fee')) {
                    $table->unsignedBigInteger('service_fee')->default(5000)->after('shipping_cost');
                }
                if (!Schema::hasColumn('orders', 'platform_commission')) {
                    $table->unsignedBigInteger('platform_commission')->default(0)->after('service_fee');
                }
                if (!Schema::hasColumn('orders', 'seller_net_income')) {
                    $table->unsignedBigInteger('seller_net_income')->default(0)->after('platform_commission');
                }
            });
        }
    }

    public function down(): void
    {
        //
    }
};