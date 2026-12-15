<?php

namespace Database\Factories;

use App\Enums\RegionLevel;
use App\Models\Region;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Region>
 */
class RegionFactory extends Factory
{
    public function definition(): array
    {
        $name = fake()->unique()->city();

        return [
            'parent_id' => null,
            'name' => $name,
            'slug' => Str::slug($name).'-'.fake()->unique()->numberBetween(1, 999999),
            'level' => RegionLevel::Province,
            'center_latitude' => fake()->latitude(8.5, 23.4),
            'center_longitude' => fake()->longitude(102.1, 109.5),
            'default_zoom' => 12,
        ];
    }
}
