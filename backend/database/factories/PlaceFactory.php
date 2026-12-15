<?php

namespace Database\Factories;

use App\Enums\PublishStatus;
use App\Models\Place;
use App\Models\Region;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Place>
 */
class PlaceFactory extends Factory
{
    public function definition(): array
    {
        $name = fake()->unique()->streetName();

        return [
            'region_id' => Region::factory(),
            'cover_media_id' => null,
            'name' => $name,
            'slug' => Str::slug($name).'-'.fake()->unique()->numberBetween(1, 999999),
            'short_description' => fake()->sentence(10),
            'address' => fake()->address(),
            'latitude' => fake()->latitude(10.70, 10.85),
            'longitude' => fake()->longitude(106.60, 106.80),
            'status' => PublishStatus::Draft,
            'published_at' => null,
        ];
    }

    public function published(): static
    {
        return $this->state(fn () => [
            'status' => PublishStatus::Published,
            'published_at' => now(),
        ]);
    }
}
