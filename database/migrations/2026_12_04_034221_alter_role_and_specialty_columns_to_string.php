<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::connection()->getDriverName() === 'mysql') {
            if (Schema::hasTable('users') && Schema::hasColumn('users', 'role')) {
                DB::statement("ALTER TABLE `users` MODIFY `role` VARCHAR(50) NOT NULL DEFAULT 'buyer'");
            }

            if (Schema::hasTable('shops') && Schema::hasColumn('shops', 'specialty')) {
                DB::statement("ALTER TABLE `shops` MODIFY `specialty` VARCHAR(50) NOT NULL DEFAULT 'atelier'");
            }
        } elseif (DB::connection()->getDriverName() === 'sqlite') {
            if (Schema::hasTable('users') && Schema::hasColumn('users', 'role')) {
                Schema::table('users', function (Blueprint $table): void {
                    $table->string('role', 50)->default('buyer')->change();
                });
            }

            if (Schema::hasTable('shops') && Schema::hasColumn('shops', 'specialty')) {
                Schema::table('shops', function (Blueprint $table): void {
                    $table->string('specialty', 50)->default('atelier')->change();
                });
            }
        }
    }

    public function down(): void
    {
        // Tidak perlu dikembalikan ke enum agar data tetap aman
    }
};
