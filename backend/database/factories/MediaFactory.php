<?php

namespace Database\Factories;

use App\Models\Media;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Media>
 */
class MediaFactory extends Factory
{
    public function definition(): array
    {
        $file = fake()->unique()->uuid().'.jpg';

        return [
            'disk' => 'public',
            'path' => 'media/'.$file,
            'original_name' => $file,
            'mime_type' => 'image/jpeg',
            'size' => fake()->numberBetween(50_000, 2_000_000),
            'alt_text' => fake()->sentence(4),
            'width' => 1600,
            'height' => 900,
            'credit' => fake()->name(),
            'license' => 'CC BY 4.0',
            'source_url' => null,
            'uploaded_by' => null,
        ];
    }

    /**
     * Media without credit and license, which may not be used in published content.
     */
    public function unlicensed(): static
    {
        return $this->state(fn () => [
            'credit' => null,
            'license' => null,
        ]);
    }
}
