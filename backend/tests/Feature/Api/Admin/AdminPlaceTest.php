<?php

namespace Tests\Feature\Api\Admin;

use App\Enums\CategoryScope;
use App\Models\Article;
use App\Models\Category;
use App\Models\Media;
use App\Models\Place;
use App\Models\Region;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminPlaceTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create();
        Sanctum::actingAs($this->admin);
    }

    /**
     * @return array<string, mixed>
     */
    private function input(array $overrides = []): array
    {
        return [
            'region_id' => Region::factory()->create()->id,
            'name' => 'Dinh Độc Lập',
            'slug' => 'dinh-doc-lap',
            'short_description' => 'Công trình kiến trúc hiện đại ở trung tâm TP.HCM.',
            'address' => '135 Nam Kỳ Khởi Nghĩa',
            'latitude' => 10.7769,
            'longitude' => 106.6953,
            'category_ids' => [],
            ...$overrides,
        ];
    }

    public function test_creates_place_as_draft_with_categories_and_audit_user(): void
    {
        $category = Category::factory()->create(['applies_to' => CategoryScope::Place]);

        $this->postJson('/api/v1/admin/places', $this->input(['category_ids' => [$category->id], 'status' => 'published']))
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.published_at', null)
            ->assertJsonPath('data.category_ids', [$category->id])
            ->assertJsonPath('data.latitude', 10.7769);

        $this->assertDatabaseHas('places', ['slug' => 'dinh-doc-lap', 'status' => 'draft', 'created_by' => $this->admin->id]);
    }

    public function test_validates_input(): void
    {
        $articleOnly = Category::factory()->create(['applies_to' => CategoryScope::Article]);
        Place::factory()->create(['slug' => 'taken']);

        $this->postJson('/api/v1/admin/places', $this->input([
            'region_id' => 999, 'slug' => 'taken', 'latitude' => 120, 'name' => '', 'category_ids' => [$articleOnly->id],
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['region_id', 'slug', 'latitude', 'name', 'category_ids.0']);
    }

    public function test_lists_places_in_any_status_with_filters(): void
    {
        Place::factory()->create(['name' => 'Chợ Bến Thành']);
        Place::factory()->published()->create(['name' => 'Nhà hát Thành phố']);
        Place::factory()->create()->delete();

        $this->getJson('/api/v1/admin/places')->assertOk()->assertJsonPath('meta.total', 2);
        $this->getJson('/api/v1/admin/places?status=published')->assertOk()->assertJsonPath('data.0.name', 'Nhà hát Thành phố');
        $this->getJson('/api/v1/admin/places?q=bến')->assertOk()->assertJsonPath('meta.total', 1);
    }

    public function test_updates_place(): void
    {
        $place = Place::factory()->create();

        $this->putJson("/api/v1/admin/places/{$place->id}", $this->input(['slug' => $place->slug, 'name' => 'Mới']))
            ->assertOk()
            ->assertJsonPath('data.name', 'Mới')
            ->assertJsonPath('data.status', 'draft');
    }

    public function test_publish_and_unpublish_place(): void
    {
        $place = Place::factory()->create();

        $this->postJson("/api/v1/admin/places/{$place->id}/publish")
            ->assertOk()
            ->assertJsonPath('data.status', 'published');
        $this->getJson("/api/v1/places/{$place->slug}")->assertOk();

        $firstPublishedAt = $place->refresh()->published_at;

        $this->postJson("/api/v1/admin/places/{$place->id}/unpublish")->assertOk()->assertJsonPath('data.status', 'draft');
        $this->getJson("/api/v1/places/{$place->slug}")->assertNotFound();

        $this->travel(1)->days();
        $this->postJson("/api/v1/admin/places/{$place->id}/publish")->assertOk();
        $this->assertTrue($place->refresh()->published_at->equalTo($firstPublishedAt));
    }

    public function test_publish_requires_licensed_cover(): void
    {
        $place = Place::factory()->create(['cover_media_id' => Media::factory()->unlicensed()->create()->id]);

        $this->postJson("/api/v1/admin/places/{$place->id}/publish")
            ->assertUnprocessable()
            ->assertJsonValidationErrors('cover_media_id');
    }

    public function test_lists_regions_with_ids(): void
    {
        $region = Region::factory()->create();

        $this->getJson('/api/v1/admin/regions')
            ->assertOk()
            ->assertJsonPath('data.0.id', $region->id)
            ->assertJsonStructure(['data' => [['id', 'parent_id', 'name', 'slug', 'level']]]);
    }

    public function test_delete_is_blocked_while_place_has_articles(): void
    {
        $place = Place::factory()->create();
        $article = Article::factory()->for($place)->create();

        $this->deleteJson("/api/v1/admin/places/{$place->id}")->assertConflict();

        $article->delete();
        $this->deleteJson("/api/v1/admin/places/{$place->id}")->assertNoContent();
        $this->assertSoftDeleted($place);
        $this->getJson("/api/v1/admin/places/{$place->id}")->assertNotFound();
    }
}
