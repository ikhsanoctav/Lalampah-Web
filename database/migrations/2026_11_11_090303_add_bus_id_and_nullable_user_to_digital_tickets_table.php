<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('digital_tickets', function (Blueprint $table) {
            $table->foreignId('bus_id')->nullable()->after('transit_route_id')->constrained('buses')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('digital_tickets', function (Blueprint $table) {
            $table->dropForeign(['bus_id']);
            $table->dropColumn('bus_id');
            $table->foreignId('user_id')->nullable(false)->change();
        });
    }
};
