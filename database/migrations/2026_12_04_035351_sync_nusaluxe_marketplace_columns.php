<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Pastikan kolom pada tabel orders lengkap
        if (Schema::hasTable('orders')) {
            Schema::table('orders', function (Blueprint $table) {
                if (!Schema::hasColumn('orders', 'user_id')) {
                    $table->foreignId('user_id')->nullable()->after('id')->constrained()->nullOnDelete();
                }
                if (!Schema::hasColumn('orders', 'order_code')) {
                    $table->string('order_code')->nullable()->after('id');
                }
                if (!Schema::hasColumn('orders', 'shop_id')) {
                    $table->unsignedBigInteger('shop_id')->nullable()->after('user_id');
                }
                if (!Schema::hasColumn('orders', 'product_id')) {
                    $table->unsignedBigInteger('product_id')->nullable()->after('shop_id');
                }
                if (!Schema::hasColumn('orders', 'body_measurement_id')) {
                    $table->unsignedBigInteger('body_measurement_id')->nullable()->after('product_id');
                }
                if (!Schema::hasColumn('orders', 'order_type')) {
                    $table->string('order_type')->default('custom');
                }
                if (!Schema::hasColumn('orders', 'standard_size')) {
                    $table->string('standard_size')->nullable();
                }
                if (!Schema::hasColumn('orders', 'total_amount')) {
                    $table->unsignedBigInteger('total_amount')->default(0);
                }
                if (!Schema::hasColumn('orders', 'status')) {
                    $table->string('status')->default('paid');
                }
                if (!Schema::hasColumn('orders', 'buyer_notes')) {
                    $table->text('buyer_notes')->nullable();
                }
            });
        }

        // 2. Pastikan kolom pada tabel products lengkap
        if (Schema::hasTable('products')) {
            Schema::table('products', function (Blueprint $table) {
                if (!Schema::hasColumn('products', 'category')) {
                    $table->string('category')->default('Gaun & Kebaya');
                }
                if (!Schema::hasColumn('products', 'is_custom_tailor')) {
                    $table->boolean('is_custom_tailor')->default(true);
                }
                if (!Schema::hasColumn('products', 'estimated_days')) {
                    $table->integer('estimated_days')->default(7);
                }
                if (!Schema::hasColumn('products', 'image_path')) {
                    $table->string('image_path')->nullable();
                }
            });
        }
    }

    public function down(): void
    {
        //
    }
};
