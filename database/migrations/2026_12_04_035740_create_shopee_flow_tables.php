<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('carts')) {
            Schema::create('carts', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->foreignId('product_id')->constrained()->cascadeOnDelete();
                $table->foreignId('body_measurement_id')->nullable()->constrained()->nullOnDelete();
                $table->string('order_type')->default('custom'); // 'ready' atau 'custom'
                $table->string('standard_size')->nullable();
                $table->unsignedInteger('quantity')->default(1);
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        if (Schema::hasTable('orders')) {
            Schema::table('orders', function (Blueprint $table) {
                if (!Schema::hasColumn('orders', 'quantity')) {
                    $table->unsignedInteger('quantity')->default(1)->after('product_id');
                }
                if (!Schema::hasColumn('orders', 'shipping_courier')) {
                    $table->string('shipping_courier')->default('Reguler (JNE/J&T)')->after('total_amount');
                }
                if (!Schema::hasColumn('orders', 'shipping_cost')) {
                    $table->unsignedBigInteger('shipping_cost')->default(25000)->after('shipping_courier');
                }
                if (!Schema::hasColumn('orders', 'payment_method')) {
                    $table->string('payment_method')->default('BCA Virtual Account')->after('shipping_cost');
                }
                if (!Schema::hasColumn('orders', 'shipping_address')) {
                    $table->text('shipping_address')->nullable()->after('payment_method');
                }
                if (!Schema::hasColumn('orders', 'tracking_number')) {
                    $table->string('tracking_number')->nullable()->after('status');
                }
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('carts');
    }
};
