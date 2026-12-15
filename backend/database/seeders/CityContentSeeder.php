<?php

namespace Database\Seeders;

use App\Enums\ArticleType;
use App\Enums\PublishStatus;
use App\Enums\SourceType;
use App\Models\Article;
use App\Models\Category;
use App\Models\Place;
use App\Models\Region;
use App\Models\Source;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Seeds the drafted content of one city: its sources, places and articles.
 *
 * Article bodies live in Markdown files ({contentDir}/{slug}.md) and cite
 * sources by draft code ([@S5], [@H2, tr. 12]); codes are replaced by real
 * source ids. Everything is published so the UI can be checked locally.
 * Safe to run more than once.
 *
 * @phpstan-type SourceData array{title: string, type: SourceType, url: string, publisher: string, published_at: ?string}
 * @phpstan-type PlaceData array{name: string, short_description: string, address: string, latitude: float, longitude: float, categories: list<string>, articles: list<array{slug: string, title: string, type: ArticleType, excerpt: string, categories: list<string>}>}
 */
abstract class CityContentSeeder extends Seeder
{
    /** Draft citation code, e.g. [@S5], [@H2] or [@S5, tr. 12]. */
    private const CITATION_CODE = '/\[@([A-Z]+\d+)((?:\s*,[^\]]*)?)\]/';

    /** The region the places belong to. */
    abstract protected function region(): Region;

    /** Directory holding the article Markdown files. */
    abstract protected function contentDir(): string;

    /** @return array<string, SourceData> sources keyed by draft code */
    abstract protected function sources(): array;

    /** @return array<string, PlaceData> places keyed by slug */
    abstract protected function places(): array;

    public function run(): void
    {
        DB::transaction(function () {
            $region = $this->region();
            $categories = Category::pluck('id', 'slug');

            $sourceIds = [];
            foreach ($this->sources() as $code => $source) {
                $sourceIds[$code] = Source::updateOrCreate(
                    ['url' => $source['url']],
                    [
                        'title' => $source['title'],
                        'source_type' => $source['type'],
                        'publisher' => $source['publisher'],
                        'published_at' => $source['published_at'],
                        'metadata' => ['draft_code' => $code],
                    ],
                )->id;
            }

            foreach ($this->places() as $placeSlug => $data) {
                $place = Place::withTrashed()->updateOrCreate(
                    ['slug' => $placeSlug],
                    [
                        'region_id' => $region->id,
                        'name' => $data['name'],
                        'short_description' => $data['short_description'],
                        'address' => $data['address'],
                        'latitude' => $data['latitude'],
                        'longitude' => $data['longitude'],
                        'status' => PublishStatus::Published,
                        'published_at' => now(),
                        'deleted_at' => null,
                    ],
                );
                $place->categories()->sync($this->categoryIds($categories->all(), $data['categories']));

                foreach ($data['articles'] as $article) {
                    [$content, $cited] = $this->resolveCitations($this->content($article['slug']), $sourceIds);

                    $model = Article::withTrashed()->updateOrCreate(
                        ['slug' => $article['slug']],
                        [
                            'place_id' => $place->id,
                            'title' => $article['title'],
                            'article_type' => $article['type'],
                            'excerpt' => $article['excerpt'],
                            'content' => $content,
                            'status' => PublishStatus::Published,
                            'published_at' => now(),
                            'deleted_at' => null,
                        ],
                    );
                    $model->categories()->sync($this->categoryIds($categories->all(), $article['categories']));
                    $model->sources()->sync($cited);
                }
            }
        });
    }

    /**
     * Replaces draft codes ([@S5], [@S5, tr. 12]) with source ids ([@17], [@17, tr. 12]).
     *
     * @param  array<string, int>  $sourceIds
     * @return array{0: string, 1: list<int>} content and the ids of the cited sources
     */
    public function resolveCitations(string $content, array $sourceIds): array
    {
        $cited = [];
        $resolved = preg_replace_callback(self::CITATION_CODE, function (array $match) use ($sourceIds, &$cited) {
            $id = $sourceIds[$match[1]] ?? throw new RuntimeException("Unknown source code {$match[1]}.");
            $cited[$id] = $id;

            return "[@{$id}{$match[2]}]";
        }, $content);

        return [$resolved, array_values($cited)];
    }

    private function content(string $slug): string
    {
        $path = $this->contentDir()."/{$slug}.md";
        if (! is_file($path)) {
            throw new RuntimeException("Missing content file {$path}.");
        }

        return trim((string) file_get_contents($path))."\n";
    }

    /**
     * @param  array<string, int>  $categories
     * @param  list<string>  $slugs
     * @return list<int>
     */
    private function categoryIds(array $categories, array $slugs): array
    {
        return array_map(
            fn (string $slug) => $categories[$slug] ?? throw new RuntimeException("Unknown category {$slug}."),
            $slugs,
        );
    }
}
