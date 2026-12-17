<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('products')) {
            Schema::create('products', function (Blueprint $table) {
                $table->id();
                $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
                $table->string('name');
                $table->string('slug')->unique();
                $table->string('category')->default('Gaun & Kebaya');
                $table->unsignedBigInteger('price');
                $table->boolean('is_custom_tailor')->default(true);
                $table->integer('estimated_days')->default(7);
                $table->text('description')->nullable();
                $table->string('image_path')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('body_measurements')) {
            Schema::create('body_measurements', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->string('label')->default('Ukuran Pribadi'); // misal: Ukuran Kebaya, Ukuran Jas
                $table->decimal('chest', 5, 1)->nullable();       // Lingkar Dada (cm)$table->decimal('waist', 5, 1)->nullable();       // Lingkar Pinggang (cm)
                $table->decimal('hips', 5, 1)->nullable();        // Lingkar Pinggul (cm)$table->decimal('shoulder', 5, 1)->nullable();    // Lebar Bahu (cm)
                $table->decimal('sleeve_length', 5, 1)->nullable(); // Panjang Lengan (cm)$table->decimal('dress_length', 5, 1)->nullable();  // Panjang Baju/Gaun (cm)
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('orders')) {
            Schema::create('orders', function (Blueprint $table) {
                $table->id();
                $table->string('order_code')->unique();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
                $table->foreignId('product_id')->constrained()->cascadeOnDelete();
                $table->foreignId('body_measurement_id')->nullable()->constrained()->nullOnDelete();
                $table->string('order_type')->default('custom'); // 'ready' atau 'custom'$table->string('standard_size')->nullable();     // S, M, L, XL jika ready
                $table->unsignedBigInteger('total_amount');
                $table->string('status')->default('paid');       // paid, cutting, tailoring, shipped, completed
                $table->text('buyer_notes')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
        Schema::dropIfExists('body_measurements');
        Schema::dropIfExists('products');
    }
};
