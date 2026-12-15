<?php

namespace Tests\Feature\Api;

use App\Enums\RegionLevel;
use App\Models\Category;
use App\Models\Place;
use App\Models\Region;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegionApiTest extends TestCase
{
    use RefreshDatabase;

    private Region $vietnam;

    private Region $hcm;

    private Region $district1;

    protected function setUp(): void
    {
        parent::setUp();

        $this->vietnam = Region::factory()->create([
            'slug' => 'viet-nam', 'name' => 'Việt Nam', 'level' => RegionLevel::Country,
            'center_latitude' => 16.0, 'center_longitude' => 106.0, 'default_zoom' => 6,
        ]);
        $this->hcm = Region::factory()->create([
            'slug' => 'ho-chi-minh', 'name' => 'TP. Hồ Chí Minh', 'parent_id' => $this->vietnam->id,
            'center_latitude' => 10.7769, 'center_longitude' => 106.7009, 'default_zoom' => 13,
        ]);
        $this->district1 = Region::factory()->create([
            'slug' => 'quan-1', 'name' => 'Quận 1', 'parent_id' => $this->hcm->id, 'level' => RegionLevel::District,
        ]);
    }

    public function test_lists_top_level_regions_with_pagination_envelope(): void
    {
        $this->getJson('/api/v1/regions')
            ->assertOk()
            ->assertExactJson([
                'data' => [[
                    'slug' => 'viet-nam',
                    'name' => 'Việt Nam',
                    'level' => 'country',
                    'parent_slug' => null,
                    'center' => ['latitude' => 16, 'longitude' => 106],
                    'default_zoom' => 6,
                ]],
                'meta' => ['current_page' => 1, 'per_page' => 12, 'last_page' => 1, 'total' => 1],
                'links' => [
                    'first' => url('/api/v1/regions?page=1'),
                    'last' => url('/api/v1/regions?page=1'),
                    'prev' => null,
                    'next' => null,
                ],
            ]);
    }

    public function test_lists_regions_by_parent(): void
    {
        $this->getJson('/api/v1/regions?parent=viet-nam')
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'ho-chi-minh')
            ->assertJsonPath('data.0.parent_slug', 'viet-nam')
            ->assertJsonPath('data.0.center', ['latitude' => 10.7769, 'longitude' => 106.7009])
            ->assertJsonCount(1, 'data');
    }

    public function test_rejects_unknown_parent_and_invalid_pagination(): void
    {
        $this->getJson('/api/v1/regions?parent=khong-ton-tai')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('parent');

        $this->getJson('/api/v1/regions?per_page=51&page=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page', 'page']);
    }

    public function test_shows_region_and_returns_404_for_unknown_slug(): void
    {
        $this->getJson('/api/v1/regions/ho-chi-minh')
            ->assertOk()
            ->assertJsonPath('data.slug', 'ho-chi-minh')
            ->assertJsonPath('data.level', 'province')
            ->assertJsonPath('data.parent_slug', 'viet-nam')
            ->assertJsonPath('data.default_zoom', 13);

        $this->getJson('/api/v1/regions/khong-ton-tai')
            ->assertNotFound()
            ->assertExactJson(['message' => 'Not Found']);
    }

    public function test_lists_children(): void
    {
        $this->getJson('/api/v1/regions/ho-chi-minh/children')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'quan-1')
            ->assertJsonPath('data.0.parent_slug', 'ho-chi-minh')
            ->assertJsonPath('meta.total', 1);

        $this->getJson('/api/v1/regions/khong-ton-tai/children')->assertNotFound();
    }

    public function test_region_places_include_descendants_and_only_published(): void
    {
        $history = Category::factory()->create(['slug' => 'history']);
        $inCity = Place::factory()->published()->for($this->hcm)->create(['name' => 'A']);
        $inDistrict = Place::factory()->published()->for($this->district1)->create(['name' => 'B']);
        $inDistrict->categories()->attach($history);
        Place::factory()->for($this->hcm)->create(['name' => 'Draft']);

        $this->getJson('/api/v1/regions/ho-chi-minh/places')
            ->assertOk()
            ->assertJsonPath('data.*.slug', [$inCity->slug, $inDistrict->slug])
            ->assertJsonPath('meta.total', 2);

        $this->getJson('/api/v1/regions/ho-chi-minh/places?category=history')
            ->assertOk()
            ->assertJsonPath('data.*.slug', [$inDistrict->slug]);

        $this->getJson('/api/v1/regions/quan-1/places')
            ->assertOk()
            ->assertJsonPath('data.*.slug', [$inDistrict->slug]);

        $this->getJson('/api/v1/regions/ho-chi-minh/places?category=khong-ton-tai')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('category');

        $this->getJson('/api/v1/regions/khong-ton-tai/places')->assertNotFound();
    }
}
