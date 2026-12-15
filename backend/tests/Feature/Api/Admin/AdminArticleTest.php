<?php

namespace Tests\Feature\Api\Admin;

use App\Enums\CategoryScope;
use App\Models\Article;
use App\Models\Category;
use App\Models\Media;
use App\Models\Place;
use App\Models\Source;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminArticleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Sanctum::actingAs(User::factory()->create());
    }

    /**
     * @return array<string, mixed>
     */
    private function input(Place $place, array $overrides = []): array
    {
        return [
            'place_id' => $place->id,
            'title' => 'Kiến trúc của Ngô Viết Thụ',
            'slug' => 'dinh-doc-lap-kien-truc',
            'article_type' => 'detail',
            'excerpt' => 'Cách kiến trúc sư kết hợp ngôn ngữ hiện đại với biểu tượng phương Đông.',
            'content' => "## Bối cảnh\n\nNội dung.",
            ...$overrides,
        ];
    }

    public function test_creates_article_as_draft_with_relations(): void
    {
        $place = Place::factory()->create();
        $category = Category::factory()->create(['applies_to' => CategoryScope::Article]);
        $source = Source::factory()->create();
        $media = Media::factory()->create();

        $this->postJson('/api/v1/admin/articles', $this->input($place, [
            'status' => 'published',
            'category_ids' => [$category->id],
            'source_ids' => [$source->id],
            'media' => [['media_id' => $media->id, 'role' => 'inline', 'position' => 2, 'caption' => 'Mặt tiền']],
        ]))
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.category_ids', [$category->id])
            ->assertJsonPath('data.source_ids', [$source->id])
            ->assertJsonPath('data.media.0', ['media_id' => $media->id, 'role' => 'inline', 'position' => 2, 'caption' => 'Mặt tiền']);
    }

    public function test_rejects_second_overview_for_same_place(): void
    {
        $place = Place::factory()->create();
        Article::factory()->overview()->for($place)->create();

        $this->postJson('/api/v1/admin/articles', $this->input($place, ['article_type' => 'overview', 'slug' => 'second']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['article_type' => 'This place already has an overview.']);

        $detail = Article::factory()->for($place)->create();
        $this->putJson("/api/v1/admin/articles/{$detail->id}", $this->input($place, ['article_type' => 'overview', 'slug' => $detail->slug]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('article_type');
    }

    public function test_deleted_overview_frees_the_slot(): void
    {
        $place = Place::factory()->create();
        $old = Article::factory()->overview()->for($place)->create();

        $this->deleteJson("/api/v1/admin/articles/{$old->id}")->assertNoContent();
        $this->postJson('/api/v1/admin/articles', $this->input($place, ['article_type' => 'overview', 'slug' => 'new-overview']))
            ->assertCreated();
    }

    public function test_rejects_deleted_place_and_place_only_category(): void
    {
        $place = Place::factory()->create();
        $place->delete();
        $placeOnly = Category::factory()->create(['applies_to' => CategoryScope::Place]);

        $this->postJson('/api/v1/admin/articles', $this->input($place, ['category_ids' => [$placeOnly->id]]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['place_id', 'category_ids.0']);
    }

    public function test_publish_checks_content_model_rules(): void
    {
        $article = Article::factory()->create([
            'excerpt' => null,
            'content' => "Theo nguồn [@999]. ![Ảnh](media:777)",
            'cover_media_id' => Media::factory()->unlicensed()->create()->id,
        ]);
        $article->media()->attach(Media::factory()->unlicensed()->create(), ['role' => 'gallery']);

        $this->postJson("/api/v1/admin/articles/{$article->id}/publish")
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['excerpt', 'source_ids', 'cover_media_id', 'media', 'content']);

        $this->assertDatabaseHas('articles', ['id' => $article->id, 'status' => 'draft']);
    }

    public function test_publish_accepts_valid_article_and_draft_is_hidden_from_public_api_and_search(): void
    {
        $place = Place::factory()->published()->create();
        $source = Source::factory()->create();
        $inline = Media::factory()->create();
        $article = Article::factory()->for($place)->create([
            'title' => 'Zebracorn kiến trúc',
            'content' => "## Bối cảnh\n\nZebracorn [@{$source->id}, tr. 4].\n\n![Mặt tiền](media:{$inline->id})",
        ]);
        $article->sources()->attach($source);
        $article->media()->attach($inline, ['role' => 'inline']);

        // Draft: hidden everywhere public.
        $this->getJson("/api/v1/articles/{$article->slug}")->assertNotFound();
        $this->getJson("/api/v1/places/{$place->slug}/articles")->assertJsonCount(0, 'data');
        $this->getJson('/api/v1/search?q=Zebracorn')->assertJsonCount(0, 'data');
        $this->getJson("/api/v1/admin/articles/{$article->id}")->assertOk()->assertJsonPath('data.status', 'draft');

        $this->postJson("/api/v1/admin/articles/{$article->id}/publish")
            ->assertOk()
            ->assertJsonPath('data.status', 'published');
        $this->getJson("/api/v1/articles/{$article->slug}")->assertOk();

        // D1: hidden again while the place is a draft.
        $this->postJson("/api/v1/admin/places/{$place->id}/unpublish")->assertOk();
        $this->getJson("/api/v1/articles/{$article->slug}")->assertNotFound();
        $this->postJson("/api/v1/admin/places/{$place->id}/publish")->assertOk();

        $this->postJson("/api/v1/admin/articles/{$article->id}/unpublish")->assertOk()->assertJsonPath('data.status', 'draft');
        $this->getJson("/api/v1/articles/{$article->slug}")->assertNotFound();
        $this->getJson('/api/v1/search?q=Zebracorn')->assertJsonCount(0, 'data');
    }

    public function test_published_article_cannot_be_edited_into_an_unpublishable_state(): void
    {
        $source = Source::factory()->create();
        $article = Article::factory()->published()->create();
        $article->sources()->attach($source);

        $this->putJson("/api/v1/admin/articles/{$article->id}", $this->input($article->place, [
            'slug' => $article->slug, 'source_ids' => [],
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('source_ids');

        $this->assertDatabaseHas('article_source', ['article_id' => $article->id, 'source_id' => $source->id]);
    }

    public function test_delete_soft_deletes_and_detaches_relations(): void
    {
        $article = Article::factory()->create();
        $source = Source::factory()->create();
        $article->sources()->attach($source);

        $this->deleteJson("/api/v1/admin/articles/{$article->id}")->assertNoContent();

        $this->assertSoftDeleted($article);
        $this->assertDatabaseMissing('article_source', ['article_id' => $article->id]);
    }
}
