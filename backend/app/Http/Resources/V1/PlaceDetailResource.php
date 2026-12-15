<?php

namespace App\Http\Resources\V1;

use App\Models\Place;
use Illuminate\Http\Request;

/**
 * Place detail (OpenAPI schema: PlaceDetail). Expects `region`, `coverMedia`,
 * `categories` and the `overview_slug` attribute to be loaded.
 *
 * @mixin Place
 */
class PlaceDetailResource extends PlaceSummaryResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'address' => $this->address,
            'region' => [
                'slug' => $this->region->slug,
                'name' => $this->region->name,
            ],
            'published_at' => $this->published_at?->toIso8601ZuluString(),
            'overview_slug' => $this->overview_slug,
        ];
    }
}
