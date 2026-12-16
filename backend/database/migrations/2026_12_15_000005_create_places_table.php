<?php

use App\Support\DatabaseServer;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('places', function (Blueprint $table) {
            $table->id();
            $table->foreignId('region_id')->constrained('regions')->restrictOnDelete();
            $table->foreignId('cover_media_id')->nullable()->constrained('media')->restrictOnDelete();
            $table->string('name');
            // Unique across soft-deleted rows too (plain unique index).
            $table->string('slug')->unique();
            $table->string('short_description');
            $table->string('address')->nullable();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->enum('status', ['draft', 'published'])->default('draft');
            $table->timestamp('published_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['region_id', 'status']);
            $table->index('published_at');
            $table->index(['latitude', 'longitude']);

            // SQLite (used by the test suite) and TiDB (TiDB Cloud Starter) have no
            // InnoDB FULLTEXT indexes; search uses LIKE there (App\Services\PublicSearch).
            if (DatabaseServer::supportsInnoDbFullText(Schema::getConnection())) {
                $table->fullText(['name', 'short_description', 'address']);
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('places');
    }
};
