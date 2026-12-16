<?php

namespace Tests\Feature\Api;

use App\Models\Article;
use App\Models\Place;
use App\Support\DatabaseServer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Keyword mode of PublicSearch: place names only. Used on TiDB (no InnoDB
 * FULLTEXT) and on SQLite. On MySQL search goes through FULLTEXT, so these skip.
 */
class SearchApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (DatabaseServer::supportsInnoDbFullText()) {
            $this->markTestSkipped('Keyword mode only runs without InnoDB FULLTEXT (TiDB, SQLite).');
        }
    }

    public function test_matches_place_names_only(): void
    {
        Place::factory()->published()->create(['slug' => 'by-name', 'name' => 'Quokka Park', 'short_description' => 'Plain']);
        Place::factory()->published()->create([
            'slug' => 'by-description', 'name' => 'Alpha', 'short_description' => 'Home of the quokka', 'address' => 'Quokka Street',
        ]);
        $place = Place::factory()->published()->create(['slug' => 'parent', 'name' => 'Parent', 'short_description' => 'Plain']);
        Article::factory()->published()->for($place)->create(['title' => 'Quokka habits', 'content' => 'Quokka.']);

        $this->getJson('/api/v1/search?q=quokka')
            ->assertOk()
            ->assertJsonPath('data.*.slug', ['by-name'])
            ->assertJsonPath('data.0.type', 'place')
            ->assertJsonPath('meta.total', 1);
    }

    public function test_type_article_returns_nothing(): void
    {
        $place = Place::factory()->published()->create(['name' => 'Quokka Park']);
        Article::factory()->published()->for($place)->create(['title' => 'Quokka habits']);

        $this->getJson('/api/v1/search?q=quokka&type=article')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('meta.total', 0);
    }

    public function test_requires_every_term(): void
    {
        Place::factory()->published()->create(['slug' => 'both', 'name' => 'Quokka Wombat Park']);
        Place::factory()->published()->create(['slug' => 'one', 'name' => 'Quokka Corner']);

        $this->getJson('/api/v1/search?q=wombat quokka')
            ->assertOk()
            ->assertJsonPath('data.*.slug', ['both']);
    }

    public function test_hides_draft_places(): void
    {
        Place::factory()->create(['name' => 'Quokka Draft']);

        $this->getJson('/api/v1/search?q=quokka')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_punctuation_splits_terms_and_is_never_a_wildcard(): void
    {
        Place::factory()->published()->create(['slug' => 'match', 'name' => 'Sale 100 Quokka']);

        // "_" is not a letter or digit, so "1_0" becomes the terms "1" and "0", never a LIKE wildcard.
        $this->getJson('/api/v1/search?q=1_0')->assertOk()->assertJsonPath('data.*.slug', ['match']);
        $this->getJson('/api/v1/search?q=10_')->assertOk()->assertJsonPath('data.*.slug', ['match']);
        $this->getJson('/api/v1/search?q=1x0')->assertOk()->assertJsonCount(0, 'data');
    }
}
