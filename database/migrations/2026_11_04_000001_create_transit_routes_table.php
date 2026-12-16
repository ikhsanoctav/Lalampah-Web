<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transit_routes', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique(); // e.g. TMB-01, TMP-04D
            $table->string('name');            // e.g. Koridor 1 (Cibiru - Elang)
            $table->string('origin');          // Cibiru
            $table->string('destination');     // Elang
            $table->integer('fare')->default(5000);
            $table->string('color_hex')->default('#10B981');
            $table->string('operating_hours')->default('05:30 - 21:00 WIB');
            $table->string('service_type')->default('Bus Rapid Transit'); // BRT, Metro, Angkot
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transit_routes');
    }
};

