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
        Schema::table('shops', function (Blueprint $table): void {
            $table->string('city_id')->nullable()->change();
            $table->string('bank_name')->nullable()->change();
            $table->string('bank_account_number')->nullable()->change();
            $table->string('bank_account_name')->nullable()->change();
            $table->unique('user_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('shops', function (Blueprint $table): void {
            $table->dropUnique('shops_user_id_unique');
            $table->string('city_id')->nullable(false)->change();
            $table->string('bank_name')->nullable(false)->change();
            $table->string('bank_account_number')->nullable(false)->change();
            $table->string('bank_account_name')->nullable(false)->change();
        });
    }
};
