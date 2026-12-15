<?php

namespace Database\Seeders;

use App\Enums\CategoryScope;
use App\Models\Category;
use Illuminate\Database\Seeder;

/**
 * The five MVP categories (Database Design 1.0, section 11). Safe to run more than once.
 */
class CategorySeeder extends Seeder
{
    public const CATEGORIES = [
        'history' => 'History',
        'geography' => 'Geography',
        'culture' => 'Culture',
        'architecture' => 'Architecture',
        'nature' => 'Nature',
    ];

    public function run(): void
    {
        foreach (self::CATEGORIES as $slug => $name) {
            Category::updateOrCreate(
                ['slug' => $slug],
                ['name' => $name, 'applies_to' => CategoryScope::Both],
            );
        }
    }
}
