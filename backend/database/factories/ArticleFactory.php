<?php

namespace Database\Factories;

use App\Enums\ArticleType;
use App\Enums\PublishStatus;
use App\Models\Article;
use App\Models\Place;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Article>
 */
class ArticleFactory extends Factory
{
    public function definition(): array
    {
        $title = fake()->unique()->sentence(4);

        return [
            'place_id' => Place::factory(),
            'cover_media_id' => null,
            'title' => $title,
            'slug' => Str::slug($title).'-'.fake()->unique()->numberBetween(1, 999999),
            'article_type' => ArticleType::Detail,
            'excerpt' => fake()->sentence(15),
            'content' => "## Bối cảnh\n\n".fake()->paragraph(),
            'status' => PublishStatus::Draft,
            'published_at' => null,
        ];
    }

    public function overview(): static
    {
        return $this->state(fn () => [
            'article_type' => ArticleType::Overview,
        ]);
    }

    public function published(): static
    {
        return $this->state(fn () => [
            'status' => PublishStatus::Published,
            'published_at' => now(),
        ]);
    }
}
