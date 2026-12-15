<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('place_category', function (Blueprint $table) {
            $table->foreignId('place_id')->constrained('places')->restrictOnDelete();
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();

            $table->primary(['place_id', 'category_id']);
            $table->index('category_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('place_category');
    }
};
