<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('campaign_banners', function (Blueprint $table) {
            $table->id();
            $table->string('placement')->default('routes_screen'); // 'routes_screen', 'home'
            $table->string('badge_text')->default('AYO NAIK BUS');
            $table->string('tag')->nullable()->default('mjt');
            $table->string('title')->default('Naik TMB Yuk!');
            $table->string('description')->default('Cek jadwal koridor tujuan sekarang');
            $table->string('target_route_code')->nullable()->default('TMB-01');
            $table->string('bg_color_start')->default('#0A3B80');
            $table->string('bg_color_end')->default('#1E60B5');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Seed kampanye bawaan awal
        DB::table('campaign_banners')->insert([
            'placement' => 'routes_screen',
            'badge_text' => 'AYO NAIK BUS',
            'tag' => 'mjt',
            'title' => 'Naik TMB Yuk!',
            'description' => 'Cek jadwal koridor tujuan sekarang',
            'target_route_code' => 'TMB-01',
            'bg_color_start' => '#0A3B80',
            'bg_color_end' => '#1E60B5',
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('campaign_banners');
    }
};
