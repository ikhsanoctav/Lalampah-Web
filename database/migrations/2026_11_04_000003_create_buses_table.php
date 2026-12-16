<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('buses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transit_route_id')->nullable()->constrained('transit_routes')->nullOnDelete();
            $table->string('plate_number')->unique();
            $table->string('operator_name')->default('DAMRI Bandung'); // DAMRI, TMB, Metro
            $table->string('driver_name')->nullable();
            $table->enum('status', ['active', 'idle', 'maintenance'])->default('active');
            $table->decimal('current_lat', 10, 7)->default(-6.917464);
            $table->decimal('current_lng', 10, 7)->default(107.619123);
            $table->integer('capacity')->default(40);
            $table->integer('current_passengers')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('buses');
    }
};

