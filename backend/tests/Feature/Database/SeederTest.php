<?php

namespace Tests\Feature\Database;

use App\Enums\PublishStatus;
use App\Models\Article;
use App\Models\Category;
use App\Models\Place;
use App\Models\Region;
use Database\Seeders\CategorySeeder;
use Database\Seeders\RegionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_database_seeder_creates_reference_and_sample_data(): void
    {
        $this->seed();

        $vietnam = Region::where('slug', 'viet-nam')->firstOrFail();
        $hcm = Region::where('slug', 'ho-chi-minh')->firstOrFail();
        $this->assertSame('country', $vietnam->level->value);
        $this->assertNull($vietnam->parent_id);
        $this->assertSame($vietnam->id, $hcm->parent_id);
        $this->assertSame('10.7769000', $hcm->center_latitude);
        $this->assertSame(13, $hcm->default_zoom);

        $this->assertEqualsCanonicalizing(
            ['history', 'geography', 'culture', 'architecture', 'nature'],
            Category::pluck('slug')->all(),
        );

        $this->assertSame(3, Place::where('region_id', $hcm->id)->count());
        $this->assertTrue(Place::where('status', PublishStatus::Published)->exists());
        $this->assertTrue(Place::where('status', PublishStatus::Draft)->exists());
        $this->assertTrue(Article::where('status', PublishStatus::Published)->exists());
        $this->assertTrue(Article::where('status', PublishStatus::Draft)->exists());

        // Every place has exactly one overview.
        foreach (Place::all() as $place) {
            $this->assertSame(1, $place->articles()->where('article_type', 'overview')->count());
        }

        // Published articles have the content required to publish them.
        Article::where('status', PublishStatus::Published)->each(function (Article $article) {
            $this->assertNotEmpty($article->excerpt);
            $this->assertNotEmpty($article->content);
            $this->assertGreaterThan(0, $article->sources()->count());
            $this->assertNotNull($article->published_at);
        });
    }

    public function test_reference_seeders_can_run_twice(): void
    {
        $this->seed([RegionSeeder::class, CategorySeeder::class]);
        $this->seed([RegionSeeder::class, CategorySeeder::class]);

        $this->assertSame(2, Region::count());
        $this->assertSame(5, Category::count());
    }
}
