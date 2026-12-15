<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     *
     * Regions and categories are reference data for every environment.
     * The local CMS user, Ho Chi Minh City content (drafts from Work Item
     * 00024) and the Hà Nội trial content are only seeded in local and testing.
     */
    public function run(): void
    {
        $this->call([
            RegionSeeder::class,
            CategorySeeder::class,
        ]);

        if (app()->environment(['local', 'testing'])) {
            $this->call([
                UserSeeder::class,
                HcmcContentSeeder::class,
                HanoiContentSeeder::class,
            ]);
        }
    }
}
