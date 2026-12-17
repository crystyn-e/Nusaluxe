<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('platform_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('value');
            $table->timestamps();
        });

        DB::table('platform_settings')->insert([
            ['key' => 'commission_rate_percent', 'value' => '5', 'created_at' => now(), 'updated_at' => now()],
            ['key' => 'platform_bank_info', 'value' => 'BCA 8820192831 a.n. PT Nusaluxe Indonesia', 'created_at' => now(), 'updated_at' => now()],
        ]);

        Schema::create('admin_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('action');
            $table->string('target');
            $table->text('details')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_audit_logs');
        Schema::dropIfExists('platform_settings');
    }
};
