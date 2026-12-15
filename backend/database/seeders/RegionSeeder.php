<?php

namespace Database\Seeders;

use App\Enums\RegionLevel;
use App\Models\Region;
use Illuminate\Database\Seeder;

/**
 * Reference regions for the MVP: Vietnam (country) and Ho Chi Minh City (province).
 * Safe to run more than once.
 */
class RegionSeeder extends Seeder
{
    public function run(): void
    {
        $vietnam = Region::updateOrCreate(
            ['slug' => 'viet-nam'],
            [
                'parent_id' => null,
                'name' => 'Việt Nam',
                'level' => RegionLevel::Country,
                'center_latitude' => 16.0,
                'center_longitude' => 106.0,
                'default_zoom' => 6,
            ],
        );

        Region::updateOrCreate(
            ['slug' => 'ho-chi-minh'],
            [
                'parent_id' => $vietnam->id,
                'name' => 'TP. Hồ Chí Minh',
                'level' => RegionLevel::Province,
                'center_latitude' => 10.7769,
                'center_longitude' => 106.7009,
                'default_zoom' => 13,
            ],
        );
    }
}
