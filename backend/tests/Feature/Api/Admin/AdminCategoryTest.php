<?php

namespace Tests\Feature\Api\Admin;

use App\Enums\CategoryScope;
use App\Models\Article;
use App\Models\Category;
use App\Models\Place;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminCategoryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Sanctum::actingAs(User::factory()->create());
    }

    public function test_lists_categories_by_name(): void
    {
        Category::factory()->create(['name' => 'Lịch sử', 'slug' => 'history']);
        Category::factory()->create(['name' => 'Kiến trúc', 'slug' => 'architecture']);

        $this->getJson('/api/v1/admin/categories')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.slug', 'architecture')
            ->assertJsonStructure(['data' => [['id', 'slug', 'name', 'applies_to', 'created_at', 'updated_at']]]);
    }

    public function test_creates_category(): void
    {
        $this->postJson('/api/v1/admin/categories', ['name' => 'Bảo tàng', 'slug' => 'museum', 'applies_to' => 'place'])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'museum')
            ->assertJsonPath('data.applies_to', 'place');

        $this->assertDatabaseHas('categories', ['slug' => 'museum', 'applies_to' => 'place']);
    }

    public function test_validates_input_and_unique_slug(): void
    {
        Category::factory()->create(['slug' => 'museum']);

        $this->postJson('/api/v1/admin/categories', ['name' => '', 'slug' => 'museum', 'applies_to' => 'all'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'slug', 'applies_to']);

        $this->postJson('/api/v1/admin/categories', ['name' => 'X', 'slug' => 'Bad Slug', 'applies_to' => 'both'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    public function test_updates_category_keeping_its_own_slug(): void
    {
        $category = Category::factory()->create(['slug' => 'museum', 'name' => 'Old']);

        $this->putJson("/api/v1/admin/categories/{$category->id}", ['name' => 'New', 'slug' => 'museum', 'applies_to' => 'article'])
            ->assertOk()
            ->assertJsonPath('data.name', 'New')
            ->assertJsonPath('data.applies_to', 'article');
    }

    public function test_rejects_applies_to_change_that_breaks_assignments(): void
    {
        $category = Category::factory()->create(['applies_to' => CategoryScope::Both]);
        $place = Place::factory()->create();
        $place->categories()->attach($category);

        $this->putJson("/api/v1/admin/categories/{$category->id}", ['name' => 'X', 'slug' => $category->slug, 'applies_to' => 'article'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('applies_to');

        $other = Category::factory()->create(['applies_to' => CategoryScope::Both]);
        Article::factory()->for($place)->create()->categories()->attach($other);

        $this->putJson("/api/v1/admin/categories/{$other->id}", ['name' => 'X', 'slug' => $other->slug, 'applies_to' => 'place'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('applies_to');
    }

    public function test_deletes_unused_category(): void
    {
        $category = Category::factory()->create();

        $this->deleteJson("/api/v1/admin/categories/{$category->id}")->assertNoContent();

        $this->assertModelMissing($category);
    }

    public function test_refuses_to_delete_category_in_use(): void
    {
        $category = Category::factory()->create();
        Place::factory()->create()->categories()->attach($category);

        $this->deleteJson("/api/v1/admin/categories/{$category->id}")
            ->assertConflict()
            ->assertJsonStructure(['message']);

        $this->assertModelExists($category);
    }

    public function test_unknown_category_returns_404(): void
    {
        $this->putJson('/api/v1/admin/categories/999', ['name' => 'X', 'slug' => 'x', 'applies_to' => 'both'])->assertNotFound();
        $this->deleteJson('/api/v1/admin/categories/999')->assertNotFound();
    }
}
