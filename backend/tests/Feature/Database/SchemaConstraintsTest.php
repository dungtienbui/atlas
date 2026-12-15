<?php

namespace Tests\Feature\Database;

use App\Enums\ArticleMediaRole;
use App\Models\Article;
use App\Models\Category;
use App\Models\Media;
use App\Models\Place;
use App\Models\Region;
use App\Models\Source;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Database-level rules of Database Design Specification 1.0 (sections 5, 8 and 11).
 */
class SchemaConstraintsTest extends TestCase
{
    use RefreshDatabase;

    public function test_place_slug_is_unique_including_soft_deleted_places(): void
    {
        $place = Place::factory()->create(['slug' => 'dinh-doc-lap']);
        $place->delete();

        $this->expectException(UniqueConstraintViolationException::class);
        Place::factory()->create(['slug' => 'dinh-doc-lap']);
    }

    public function test_article_slug_is_unique_including_soft_deleted_articles(): void
    {
        $article = Article::factory()->create(['slug' => 'dinh-doc-lap-tong-quan']);
        $article->delete();

        $this->expectException(UniqueConstraintViolationException::class);
        Article::factory()->create(['slug' => 'dinh-doc-lap-tong-quan']);
    }

    public function test_region_and_category_slugs_are_unique(): void
    {
        Region::factory()->create(['slug' => 'ho-chi-minh']);
        Category::factory()->create(['slug' => 'history']);

        $this->assertThrows(
            fn () => Region::factory()->create(['slug' => 'ho-chi-minh']),
            UniqueConstraintViolationException::class,
        );
        $this->assertThrows(
            fn () => Category::factory()->create(['slug' => 'history']),
            UniqueConstraintViolationException::class,
        );
    }

    public function test_a_place_can_have_only_one_overview(): void
    {
        $place = Place::factory()->create();
        Article::factory()->overview()->for($place)->create();

        $this->expectException(UniqueConstraintViolationException::class);
        Article::factory()->overview()->for($place)->create();
    }

    public function test_a_place_can_have_one_overview_and_many_details(): void
    {
        $place = Place::factory()->create();
        $overview = Article::factory()->overview()->for($place)->create();
        Article::factory()->count(3)->for($place)->create();

        // Another place gets its own overview.
        Article::factory()->overview()->create();

        $this->assertSame(4, $place->articles()->count());
        $this->assertSame($place->id, (int) $overview->fresh()->overview_place_id);
        $this->assertSame(0, Article::whereNotNull('overview_place_id')->where('article_type', 'detail')->count());
    }

    public function test_soft_deleting_the_overview_allows_a_new_one_but_blocks_restoring_the_old(): void
    {
        $place = Place::factory()->create();
        $old = Article::factory()->overview()->for($place)->create();

        $old->delete();
        $this->assertNull(Article::withTrashed()->find($old->id)->overview_place_id);

        $new = Article::factory()->overview()->for($place)->create();
        $this->assertSame($place->id, (int) $new->fresh()->overview_place_id);

        $this->expectException(UniqueConstraintViolationException::class);
        Article::withTrashed()->find($old->id)->restore();
    }

    public function test_changing_a_detail_into_a_second_overview_is_blocked(): void
    {
        $place = Place::factory()->create();
        Article::factory()->overview()->for($place)->create();
        $detail = Article::factory()->for($place)->create();

        $this->expectException(UniqueConstraintViolationException::class);
        $detail->update(['article_type' => 'overview']);
    }

    public function test_place_requires_an_existing_region(): void
    {
        $this->expectException(QueryException::class);
        Place::factory()->create(['region_id' => 999_999]);
    }

    public function test_article_requires_an_existing_place(): void
    {
        $this->expectException(QueryException::class);
        Article::factory()->create(['place_id' => 999_999]);
    }

    public function test_region_with_places_or_children_cannot_be_deleted(): void
    {
        $parent = Region::factory()->create();
        $child = Region::factory()->create(['parent_id' => $parent->id]);
        Place::factory()->for($child)->create();

        $this->assertThrows(fn () => $parent->delete(), QueryException::class);
        $this->assertThrows(fn () => $child->delete(), QueryException::class);
        $this->assertDatabaseHas('regions', ['id' => $child->id]);
    }

    public function test_place_with_articles_cannot_be_force_deleted(): void
    {
        $article = Article::factory()->create();

        $this->expectException(QueryException::class);
        $article->place->forceDelete();
    }

    public function test_media_in_use_cannot_be_deleted(): void
    {
        $cover = Media::factory()->create();
        $inline = Media::factory()->create();
        $place = Place::factory()->create(['cover_media_id' => $cover->id]);
        $article = Article::factory()->for($place)->create();
        $article->media()->attach($inline->id, ['role' => ArticleMediaRole::Inline, 'position' => 0]);

        $this->assertThrows(fn () => $cover->delete(), QueryException::class);
        $this->assertThrows(fn () => $inline->delete(), QueryException::class);

        $unused = Media::factory()->create();
        $this->assertTrue($unused->delete());
    }

    public function test_category_in_use_cannot_be_deleted(): void
    {
        $category = Category::factory()->create();
        Place::factory()->create()->categories()->attach($category);

        $this->expectException(QueryException::class);
        $category->delete();
    }

    public function test_media_disk_and_path_are_unique(): void
    {
        Media::factory()->create(['disk' => 'public', 'path' => 'media/a.jpg']);
        Media::factory()->create(['disk' => 'local', 'path' => 'media/a.jpg']);

        $this->expectException(UniqueConstraintViolationException::class);
        Media::factory()->create(['disk' => 'public', 'path' => 'media/a.jpg']);
    }

    public function test_pivot_pairs_are_unique(): void
    {
        $article = Article::factory()->create();
        $category = Category::factory()->create();
        $source = Source::factory()->create();
        $media = Media::factory()->create();

        $article->categories()->attach($category);
        $article->sources()->attach($source);
        $article->media()->attach($media);
        $article->place->categories()->attach($category);

        $this->assertThrows(fn () => $article->categories()->attach($category), UniqueConstraintViolationException::class);
        $this->assertThrows(fn () => $article->sources()->attach($source), UniqueConstraintViolationException::class);
        $this->assertThrows(fn () => $article->media()->attach($media), UniqueConstraintViolationException::class);
        $this->assertThrows(fn () => $article->place->categories()->attach($category), UniqueConstraintViolationException::class);
    }

    public function test_defaults_match_the_data_dictionary(): void
    {
        $place = Place::create([
            'region_id' => Region::factory()->create()->id,
            'name' => 'Địa điểm',
            'slug' => 'dia-diem',
            'short_description' => 'Mô tả',
            'latitude' => 10.7770000,
            'longitude' => 106.6953000,
        ])->fresh();
        $article = Article::create([
            'place_id' => $place->id,
            'title' => 'Bài',
            'slug' => 'bai',
            'article_type' => 'detail',
        ])->fresh();
        $article->media()->attach(Media::factory()->create());

        $this->assertSame('draft', $place->status->value);
        $this->assertSame('10.7770000', $place->latitude);
        $this->assertSame('draft', $article->status->value);
        $this->assertNull($article->overview_place_id);
        $this->assertSame(ArticleMediaRole::Gallery, $article->media()->first()->pivot->role);
        $this->assertSame(0, $article->media()->first()->pivot->position);
    }
}
