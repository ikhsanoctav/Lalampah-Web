<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('digital_tickets', function (Blueprint $table) {
            $table->id();
            $table->string('ticket_code')->unique();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('transit_route_id')->constrained('transit_routes')->cascadeOnDelete();
            $table->integer('fare')->default(5000);
            $table->string('payment_method')->default('QRIS');
            $table->enum('status', ['active', 'used', 'expired'])->default('active');
            $table->timestamp('issued_at')->useCurrent();
            $table->timestamp('valid_until');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('digital_tickets');
    }
};

