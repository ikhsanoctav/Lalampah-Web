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
        Schema::table('users', function (Blueprint $table) {
            $table->string('nik', 20)->nullable()->unique()->after('nip');
            $table->string('gender', 20)->nullable()->after('birth_place');
            $table->string('sim_number', 50)->nullable()->after('gender');
            $table->string('duty_shift', 100)->nullable()->after('sim_number');
            $table->string('passenger_category', 50)->default('Umum')->after('duty_shift');
            $table->string('status', 30)->default('active')->after('passenger_category');
            $table->string('operator_name', 100)->nullable()->after('status');
            $table->string('assigned_stop_name', 150)->nullable()->after('operator_name');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'nik',
                'gender',
                'sim_number',
                'duty_shift',
                'passenger_category',
                'status',
                'operator_name',
                'assigned_stop_name',
            ]);
        });
    }
};
