<?php

namespace Tests\Feature\Api;

use App\Enums\CategoryScope;
use App\Models\Article;
use App\Models\Category;
use App\Models\Media;
use App\Models\Place;
use App\Models\Region;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class PlaceApiTest extends TestCase
{
    use RefreshDatabase;

    private Region $hcm;

    protected function setUp(): void
    {
        parent::setUp();

        $this->hcm = Region::factory()->create(['slug' => 'ho-chi-minh', 'name' => 'TP. Hồ Chí Minh']);
    }

    public function test_lists_published_place_summaries_only(): void
    {
        $cover = Media::factory()->create([
            'disk' => 'public', 'path' => 'media/cover.jpg', 'alt_text' => 'Mặt tiền',
            'width' => 1600, 'height' => 900, 'credit' => 'Atlas', 'license' => 'CC BY 4.0', 'source_url' => null,
        ]);
        $architecture = Category::factory()->create(['slug' => 'architecture', 'name' => 'Kiến trúc']);
        $place = Place::factory()->published()->for($this->hcm)->create([
            'slug' => 'dinh-doc-lap', 'name' => 'Dinh Độc Lập', 'short_description' => 'Mô tả',
            'latitude' => 10.777, 'longitude' => 106.6953, 'cover_media_id' => $cover->id,
        ]);
        $place->categories()->attach($architecture);
        $draft = Place::factory()->for($this->hcm)->create();
        $deleted = Place::factory()->published()->for($this->hcm)->create();
        $deleted->delete();

        $this->getJson('/api/v1/places')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonMissing(['slug' => $draft->slug])
            ->assertJsonMissing(['slug' => $deleted->slug])
            ->assertExactJsonStructure([
                'data' => ['*' => ['slug', 'name', 'short_description', 'coordinates' => ['latitude', 'longitude'],
                    'cover' => ['url', 'alt_text', 'width', 'height', 'credit', 'license', 'source_url'],
                    'categories' => ['*' => ['slug', 'name']]]],
                'meta' => ['current_page', 'per_page', 'last_page', 'total'],
                'links' => ['first', 'last', 'prev', 'next'],
            ])
            ->assertJsonPath('data.0', [
                'slug' => 'dinh-doc-lap',
                'name' => 'Dinh Độc Lập',
                'short_description' => 'Mô tả',
                'coordinates' => ['latitude' => 10.777, 'longitude' => 106.6953],
                'cover' => [
                    'url' => url('/storage/media/cover.jpg'),
                    'alt_text' => 'Mặt tiền',
                    'width' => 1600,
                    'height' => 900,
                    'credit' => 'Atlas',
                    'license' => 'CC BY 4.0',
                    'source_url' => null,
                ],
                'categories' => [['slug' => 'architecture', 'name' => 'Kiến trúc']],
            ]);
    }

    public function test_filters_by_region_including_descendants_and_category(): void
    {
        $district = Region::factory()->create(['slug' => 'quan-1', 'parent_id' => $this->hcm->id]);
        $other = Region::factory()->create(['slug' => 'ha-noi']);
        $culture = Category::factory()->create(['slug' => 'culture', 'applies_to' => CategoryScope::Place]);

        $a = Place::factory()->published()->for($this->hcm)->create(['name' => 'A']);
        $b = Place::factory()->published()->for($district)->create(['name' => 'B']);
        $c = Place::factory()->published()->for($other)->create(['name' => 'C']);
        $b->categories()->attach($culture);
        $c->categories()->attach($culture);

        $this->getJson('/api/v1/places?region=ho-chi-minh')
            ->assertOk()->assertJsonPath('data.*.slug', [$a->slug, $b->slug]);

        $this->getJson('/api/v1/places?category=culture')
            ->assertOk()->assertJsonPath('data.*.slug', [$b->slug, $c->slug]);

        $this->getJson('/api/v1/places?region=ho-chi-minh&category=culture')
            ->assertOk()->assertJsonPath('data.*.slug', [$b->slug]);
    }

    public function test_filters_by_bbox(): void
    {
        $inside = Place::factory()->published()->for($this->hcm)->create(['latitude' => 10.78, 'longitude' => 106.70]);
        Place::factory()->published()->for($this->hcm)->create(['latitude' => 21.03, 'longitude' => 105.85]);

        $this->getJson('/api/v1/places?bbox=10.70,106.60,10.85,106.75')
            ->assertOk()
            ->assertJsonPath('data.*.slug', [$inside->slug]);
    }

    public function test_validates_filters(): void
    {
        foreach ([
            'bbox=abc',
            'bbox=10.70,106.60,10.85',
            'bbox=10.85,106.60,10.70,106.75',   // south > north
            'bbox=10.70,106.75,10.85,106.60',   // west > east
            'bbox=-91,106.60,10.85,106.75',     // latitude out of range
            'bbox=10.70,106.60,10.85,181',      // longitude out of range
        ] as $query) {
            $this->getJson('/api/v1/places?'.$query)
                ->assertUnprocessable()
                ->assertJsonValidationErrors('bbox');
        }

        $this->getJson('/api/v1/places?region=khong-ton-tai&category=khong-ton-tai&per_page=0')
            ->assertUnprocessable()
            ->assertJsonStructure(['message', 'errors' => ['region', 'category', 'per_page']]);
    }

    public function test_paginates_with_per_page(): void
    {
        Place::factory()->published()->for($this->hcm)->count(3)->create();

        $this->getJson('/api/v1/places?per_page=2&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta', ['current_page' => 2, 'per_page' => 2, 'last_page' => 2, 'total' => 3])
            ->assertJsonPath('links.prev', url('/api/v1/places?per_page=2&page=1'))
            ->assertJsonPath('links.next', null);
    }

    public function test_shows_place_detail_with_published_overview_slug(): void
    {
        Carbon::setTestNow('2026-12-15 10:00:00');
        $place = Place::factory()->published()->for($this->hcm)->create(['slug' => 'dinh-doc-lap', 'address' => '135 Nam Kỳ Khởi Nghĩa']);
        Article::factory()->overview()->published()->for($place)->create(['slug' => 'dinh-doc-lap-tong-quan']);

        $this->getJson('/api/v1/places/dinh-doc-lap')
            ->assertOk()
            ->assertJsonPath('data.slug', 'dinh-doc-lap')
            ->assertJsonPath('data.address', '135 Nam Kỳ Khởi Nghĩa')
            ->assertJsonPath('data.region', ['slug' => 'ho-chi-minh', 'name' => 'TP. Hồ Chí Minh'])
            ->assertJsonPath('data.published_at', '2026-12-15T10:00:00Z')
            ->assertJsonPath('data.overview_slug', 'dinh-doc-lap-tong-quan')
            ->assertJsonPath('data.cover', null)
            ->assertJsonMissingPath('data.id')
            ->assertJsonMissingPath('data.status');
    }

    public function test_overview_slug_is_null_when_overview_is_draft(): void
    {
        $place = Place::factory()->published()->for($this->hcm)->create(['slug' => 'cho-ben-thanh']);
        Article::factory()->overview()->for($place)->create();

        $this->getJson('/api/v1/places/cho-ben-thanh')
            ->assertOk()
            ->assertJsonPath('data.overview_slug', null);
    }

    public function test_draft_and_soft_deleted_places_return_404(): void
    {
        Place::factory()->for($this->hcm)->create(['slug' => 'ban-nhap']);
        Place::factory()->published()->for($this->hcm)->create(['slug' => 'da-xoa'])->delete();

        foreach (['ban-nhap', 'da-xoa', 'khong-ton-tai'] as $slug) {
            $this->getJson("/api/v1/places/{$slug}")
                ->assertNotFound()
                ->assertExactJson(['message' => 'Not Found']);
            $this->getJson("/api/v1/places/{$slug}/articles")->assertNotFound();
        }
    }

    public function test_lists_place_articles_overview_first_then_newest_details(): void
    {
        $place = Place::factory()->published()->for($this->hcm)->create(['slug' => 'dinh-doc-lap']);
        $older = Article::factory()->published()->for($place)->create(['published_at' => '2026-12-01 00:00:00']);
        $newer = Article::factory()->published()->for($place)->create(['published_at' => '2026-12-10 00:00:00']);
        $overview = Article::factory()->overview()->published()->for($place)->create(['published_at' => '2026-11-01 00:00:00']);
        $draft = Article::factory()->for($place)->create();

        $this->getJson('/api/v1/places/dinh-doc-lap/articles')
            ->assertOk()
            ->assertJsonPath('data.*.slug', [$overview->slug, $newer->slug, $older->slug])
            ->assertJsonMissing(['slug' => $draft->slug])
            ->assertExactJsonStructure([
                'data' => ['*' => ['slug', 'title', 'article_type', 'excerpt', 'cover', 'published_at']],
                'meta' => ['current_page', 'per_page', 'last_page', 'total'],
                'links' => ['first', 'last', 'prev', 'next'],
            ]);

        $this->getJson('/api/v1/places/dinh-doc-lap/articles?type=detail')
            ->assertOk()
            ->assertJsonPath('data.*.slug', [$newer->slug, $older->slug]);

        $this->getJson('/api/v1/places/dinh-doc-lap/articles?type=other')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('type');
    }
}
