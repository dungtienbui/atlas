<?php

namespace Tests\Feature\Api;

use App\Enums\CategoryScope;
use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Category::factory()->create(['slug' => 'history', 'name' => 'Lịch sử', 'applies_to' => CategoryScope::Both]);
        Category::factory()->create(['slug' => 'nature', 'name' => 'Thiên nhiên', 'applies_to' => CategoryScope::Place]);
        Category::factory()->create(['slug' => 'biography', 'name' => 'Nhân vật', 'applies_to' => CategoryScope::Article]);
    }

    public function test_lists_all_categories_without_pagination(): void
    {
        $this->getJson('/api/v1/categories')
            ->assertOk()
            ->assertExactJson(['data' => [
                ['slug' => 'history', 'name' => 'Lịch sử', 'applies_to' => 'both'],
                ['slug' => 'biography', 'name' => 'Nhân vật', 'applies_to' => 'article'],
                ['slug' => 'nature', 'name' => 'Thiên nhiên', 'applies_to' => 'place'],
            ]]);
    }

    public function test_filters_by_applies_to_including_both(): void
    {
        $this->getJson('/api/v1/categories?applies_to=place')
            ->assertOk()
            ->assertJsonPath('data.*.slug', ['history', 'nature']);

        $this->getJson('/api/v1/categories?applies_to=both')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('applies_to');
    }

    public function test_shows_category_or_404(): void
    {
        $this->getJson('/api/v1/categories/nature')
            ->assertOk()
            ->assertExactJson(['data' => ['slug' => 'nature', 'name' => 'Thiên nhiên', 'applies_to' => 'place']]);

        $this->getJson('/api/v1/categories/khong-ton-tai')
            ->assertNotFound()
            ->assertExactJson(['message' => 'Not Found']);
    }
}
