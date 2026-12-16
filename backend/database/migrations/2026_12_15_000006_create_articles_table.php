<?php

use App\Support\DatabaseServer;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('articles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('place_id')->constrained('places')->restrictOnDelete();
            $table->foreignId('cover_media_id')->nullable()->constrained('media')->restrictOnDelete();
            $table->string('title');
            // Unique across soft-deleted rows too (plain unique index).
            $table->string('slug')->unique();
            $table->enum('article_type', ['overview', 'detail']);
            $table->string('excerpt')->nullable();
            $table->longText('content')->nullable();
            $table->enum('status', ['draft', 'published'])->default('draft');
            $table->timestamp('published_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->softDeletes();

            // One non-deleted overview per place: the column holds place_id only
            // for a live overview, and NULLs do not collide in a unique index.
            // CASE is used instead of IF() so the same DDL runs on SQLite in tests.
            $table->unsignedBigInteger('overview_place_id')
                ->nullable()
                ->storedAs("CASE WHEN article_type = 'overview' AND deleted_at IS NULL THEN place_id ELSE NULL END")
                ->unique();

            $table->index(['place_id', 'status', 'article_type']);
            $table->index('published_at');

            // SQLite (used by the test suite) and TiDB (TiDB Cloud Starter) have no
            // InnoDB FULLTEXT indexes; search uses LIKE there (App\Services\PublicSearch).
            if (DatabaseServer::supportsInnoDbFullText(Schema::getConnection())) {
                $table->fullText(['title', 'excerpt', 'content']);
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('articles');
    }
};
