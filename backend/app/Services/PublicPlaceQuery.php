<?php

namespace App\Services;

use App\Models\Place;
use App\Models\Region;
use Illuminate\Database\Eloquent\Builder;

/**
 * Builds the published-place query shared by GET /places and GET /regions/{slug}/places.
 */
class PublicPlaceQuery
{
    /**
     * @param  array{south: float, west: float, north: float, east: float}|null  $bbox
     * @return Builder<Place>
     */
    public function build(?Region $region = null, ?string $categorySlug = null, ?array $bbox = null): Builder
    {
        return Place::published()
            ->with(['coverMedia', 'categories'])
            // A region filter includes places of all descendant regions.
            ->when($region, fn (Builder $query) => $query->whereIn('region_id', $region->selfAndDescendantIds()))
            ->when($categorySlug, fn (Builder $query) => $query->whereHas(
                'categories',
                fn (Builder $category) => $category->where('slug', $categorySlug),
            ))
            ->when($bbox, fn (Builder $query) => $query
                ->whereBetween('latitude', [$bbox['south'], $bbox['north']])
                ->whereBetween('longitude', [$bbox['west'], $bbox['east']]))
            ->orderBy('name')
            ->orderBy('id');
    }
}
