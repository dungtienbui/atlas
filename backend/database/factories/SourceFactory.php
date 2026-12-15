<?php

namespace Database\Factories;

use App\Enums\SourceType;
use App\Models\Source;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Source>
 */
class SourceFactory extends Factory
{
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(5),
            'source_type' => SourceType::Website,
            'url' => fake()->url(),
            'publisher' => fake()->company(),
            'published_at' => null,
            'metadata' => null,
        ];
    }
}
