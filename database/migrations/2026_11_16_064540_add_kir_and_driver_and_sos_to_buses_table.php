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
        Schema::table('buses', function (Blueprint $table) {
            $table->date('kir_expiry_date')->nullable()->after('status');
            $table->foreignId('driver_id')->nullable()->constrained('users')->nullOnDelete()->after('driver_name');
            $table->timestamp('sos_triggered_at')->nullable()->after('current_passengers');
            $table->string('sos_reason', 255)->nullable()->after('sos_triggered_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('buses', function (Blueprint $table) {
            $table->dropForeign(['driver_id']);
            $table->dropColumn(['kir_expiry_date', 'driver_id', 'sos_triggered_at', 'sos_reason']);
        });
    }
};
