<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('news_articles', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('category')->default('INFO KORIDOR');
            $table->string('author')->default('Dishub Kota Bandung');
            $table->string('read_time')->default('3 Menit Baca');
            $table->text('summary');
            $table->longText('content');
            $table->string('image_url')->nullable();
            $table->boolean('is_published')->default(true);
            $table->timestamp('published_at')->useCurrent();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('news_articles');
    }
};

