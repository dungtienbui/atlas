<?php

namespace Tests\Feature\Database;

use App\Enums\ArticleType;
use App\Models\Article;
use App\Models\Category;
use App\Models\Place;
use App\Models\Region;
use App\Models\Source;
use App\Models\User;
use App\Services\ContentPublishRules;
use Database\Seeders\CategorySeeder;
use Database\Seeders\HanoiContentSeeder;
use Database\Seeders\HcmcContentSeeder;
use Database\Seeders\RegionSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use RuntimeException;
use Tests\TestCase;

class SeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_database_seeder_creates_reference_data_and_city_content(): void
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

        $hanoi = Region::where('slug', HanoiContentSeeder::REGION_SLUG)->firstOrFail();
        $this->assertSame($vietnam->id, $hanoi->parent_id);
        $this->assertSame('province', $hanoi->level->value);

        $this->assertSame(9, Place::where('region_id', $hcm->id)->count());
        $this->assertSame(5, Place::where('region_id', $hanoi->id)->count());
        $this->assertSame(14, Article::where('article_type', 'overview')->count());
        $this->assertSame(12, Article::where('article_type', 'detail')->count());
        $this->assertSame(41, Source::count());
        $this->assertTrue(User::where('email', UserSeeder::EMAIL)->exists());

        // Every place has exactly one overview.
        foreach (Place::all() as $place) {
            $this->assertSame(1, $place->articles()->where('article_type', 'overview')->count());
        }
    }

    public function test_city_content_passes_publish_rules_and_content_model_limits(): void
    {
        $this->seed();
        $rules = app(ContentPublishRules::class);

        Place::all()->each(function (Place $place) use ($rules) {
            $rules->assertPlaceCanPublish($place);
            $this->assertLessThanOrEqual(255, mb_strlen($place->short_description));
        });

        Article::with('place')->get()->each(function (Article $article) use ($rules) {
            // Throws if a citation does not match an attached source, or a source/excerpt is missing.
            $rules->assertArticleCanPublish($article);

            $this->assertStringStartsWith($article->place->slug.'-', $article->slug);
            $this->assertMatchesRegularExpression('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $article->slug);
            $this->assertDoesNotMatchRegularExpression('/\[@[A-Z]+\d+/', $article->content, $article->slug);

            // Excerpt fits the column and contains no citation.
            $this->assertLessThanOrEqual(255, mb_strlen($article->excerpt), $article->slug);
            $this->assertStringNotContainsString('[@', $article->excerpt, $article->slug);

            // Template headings (Content Model Specification 1.0, §5).
            $headings = $article->article_type === ArticleType::Overview
                ? ['## Giới thiệu', '## Lịch sử tóm tắt', '## Điểm nổi bật', '## Tìm hiểu thêm']
                : ['## Bối cảnh', '## Tóm lại'];
            foreach ($headings as $heading) {
                $this->assertStringContainsString($heading, $article->content, $article->slug);
            }

            // Every attached source is cited in the text.
            preg_match_all('/\[@(\d+)/', $article->content, $matches);
            $this->assertEqualsCanonicalizing(
                array_values(array_unique(array_map('intval', $matches[1]))),
                $article->sources->pluck('id')->all(),
                $article->slug,
            );
        });
    }

    public function test_hcmc_content_seeder_can_run_twice(): void
    {
        $this->seed([RegionSeeder::class, CategorySeeder::class, HcmcContentSeeder::class]);
        $this->seed(HcmcContentSeeder::class);

        $this->assertSame(9, Place::count());
        $this->assertSame(21, Article::count());
        $this->assertSame(30, Source::count());
    }

    public function test_hanoi_content_seeder_can_run_twice_without_touching_hcmc(): void
    {
        $this->seed([RegionSeeder::class, CategorySeeder::class, HanoiContentSeeder::class]);
        $this->seed(HanoiContentSeeder::class);

        $this->assertSame(3, Region::count());
        $this->assertSame(5, Place::count());
        $this->assertSame(5, Article::count());
        $this->assertSame(11, Source::count());
        $this->assertSame(
            [HanoiContentSeeder::REGION_SLUG],
            Place::with('region')->get()->pluck('region.slug')->unique()->values()->all(),
        );
    }

    public function test_user_seeder_creates_a_local_cms_login_once(): void
    {
        $this->seed(UserSeeder::class);
        $this->seed(UserSeeder::class);

        $this->assertSame(1, User::where('email', UserSeeder::EMAIL)->count());

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => UserSeeder::EMAIL,
            'password' => UserSeeder::PASSWORD,
        ])->assertOk();
    }

    public function test_user_seeder_refuses_to_run_in_production(): void
    {
        $this->app['env'] = 'production';

        try {
            $this->expectException(RuntimeException::class);
            (new UserSeeder)->run();
        } finally {
            $this->assertSame(0, User::count());
        }
    }

    public function test_unknown_source_code_is_rejected(): void
    {
        $this->expectException(RuntimeException::class);

        (new HcmcContentSeeder)->resolveCitations('Văn bản [@S99].', ['S1' => 1]);
    }

    public function test_citation_codes_keep_their_locator(): void
    {
        [$content, $cited] = (new HcmcContentSeeder)->resolveCitations(
            'A [@S2] B [@S1, tr. 12] C [@S2]',
            ['S1' => 7, 'S2' => 9],
        );

        $this->assertSame('A [@9] B [@7, tr. 12] C [@9]', $content);
        $this->assertSame([9, 7], $cited);
    }

    public function test_reference_seeders_can_run_twice(): void
    {
        $this->seed([RegionSeeder::class, CategorySeeder::class]);
        $this->seed([RegionSeeder::class, CategorySeeder::class]);

        $this->assertSame(2, Region::count());
        $this->assertSame(5, Category::count());
    }
}
