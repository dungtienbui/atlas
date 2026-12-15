<?php

namespace Tests\Feature\Api;

use App\Enums\ArticleMediaRole;
use App\Enums\SourceType;
use App\Models\Article;
use App\Models\Category;
use App\Models\Media;
use App\Models\Place;
use App\Models\Source;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ArticleApiTest extends TestCase
{
    use RefreshDatabase;

    private Place $place;

    protected function setUp(): void
    {
        parent::setUp();

        $this->place = Place::factory()->published()->create(['slug' => 'dinh-doc-lap', 'name' => 'Dinh Độc Lập']);
    }

    public function test_shows_article_detail(): void
    {
        $unused = Source::factory()->create(['title' => 'A - chưa trích dẫn']);
        $second = Source::factory()->create(['title' => 'Z - trích sau']);
        $first = Source::factory()->create([
            'title' => 'M - trích trước', 'source_type' => SourceType::Book,
            'url' => null, 'publisher' => 'NXB', 'published_at' => '2020-05-01',
        ]);
        $inline = Media::factory()->create(['disk' => 'public', 'path' => 'media/inline.jpg', 'credit' => 'Atlas', 'license' => 'CC BY 4.0']);
        $category = Category::factory()->create(['slug' => 'history', 'name' => 'Lịch sử']);

        $article = Article::factory()->published()->for($this->place)->create([
            'slug' => 'kien-truc',
            'content' => "Mở đầu [@{$first->id}, tr. 45].\n\n![Ảnh](media:{$inline->id})\n\nTiếp [@{$second->id}] và [@{$first->id}].",
        ]);
        $article->sources()->attach([$unused->id, $second->id, $first->id]);
        $article->categories()->attach($category);
        $article->media()->attach($inline->id, ['role' => ArticleMediaRole::Inline, 'position' => 0, 'caption' => 'Chú thích']);

        $this->getJson('/api/v1/articles/kien-truc')
            ->assertOk()
            ->assertJsonPath('data.slug', 'kien-truc')
            ->assertJsonPath('data.article_type', 'detail')
            ->assertJsonPath('data.content', $article->content)
            ->assertJsonPath('data.place', ['slug' => 'dinh-doc-lap', 'name' => 'Dinh Độc Lập'])
            ->assertJsonPath('data.categories', [['slug' => 'history', 'name' => 'Lịch sử']])
            ->assertJsonPath('data.sources.*.id', [$first->id, $second->id, $unused->id])
            ->assertJsonPath('data.sources.0', [
                'id' => $first->id,
                'title' => 'M - trích trước',
                'source_type' => 'book',
                'url' => null,
                'publisher' => 'NXB',
                'published_at' => '2020-05-01',
            ])
            ->assertJsonPath('data.media.0.media_id', $inline->id)
            ->assertJsonPath('data.media.0.url', url('/storage/media/inline.jpg'))
            ->assertJsonPath('data.media.0.role', 'inline')
            ->assertJsonPath('data.media.0.position', 0)
            ->assertJsonPath('data.media.0.caption', 'Chú thích')
            ->assertJsonMissingPath('data.status')
            ->assertJsonMissingPath('data.sources.0.metadata');
    }

    public function test_sources_endpoint_uses_citation_order(): void
    {
        $b = Source::factory()->create(['title' => 'B']);
        $a = Source::factory()->create(['title' => 'A']);
        $cited = Source::factory()->create(['title' => 'Z']);
        $article = Article::factory()->published()->for($this->place)->create([
            'slug' => 'bai-viet',
            'content' => "Nội dung [@{$cited->id}].",
        ]);
        $article->sources()->attach([$b->id, $a->id, $cited->id]);

        $this->getJson('/api/v1/articles/bai-viet/sources')
            ->assertOk()
            ->assertJsonPath('data.*.id', [$cited->id, $a->id, $b->id])
            ->assertJsonMissingPath('meta');
    }

    public function test_hidden_articles_return_404(): void
    {
        Article::factory()->for($this->place)->create(['slug' => 'ban-nhap']);
        Article::factory()->published()->for($this->place)->create(['slug' => 'da-xoa'])->delete();
        $draftPlace = Place::factory()->create();
        Article::factory()->published()->for($draftPlace)->create(['slug' => 'place-nhap']);
        $deletedPlace = Place::factory()->published()->create();
        Article::factory()->published()->for($deletedPlace)->create(['slug' => 'place-da-xoa']);
        $deletedPlace->delete();

        foreach (['ban-nhap', 'da-xoa', 'place-nhap', 'place-da-xoa', 'khong-ton-tai'] as $slug) {
            $this->getJson("/api/v1/articles/{$slug}")
                ->assertNotFound()
                ->assertExactJson(['message' => 'Not Found']);
            $this->getJson("/api/v1/articles/{$slug}/sources")->assertNotFound();
        }
    }
}
