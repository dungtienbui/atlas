<?php

namespace App\Http\Resources\V1;

use App\Models\Place;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Minimal place fields for map markers and lists (OpenAPI schema: PlaceSummary).
 * Expects `coverMedia` and `categories` to be loaded.
 *
 * @mixin Place
 */
class PlaceSummaryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'slug' => $this->slug,
            'name' => $this->name,
            'short_description' => $this->short_description,
            'coordinates' => [
                'latitude' => (float) $this->latitude,
                'longitude' => (float) $this->longitude,
            ],
            'cover' => $this->coverMedia ? new ImageResource($this->coverMedia) : null,
            'categories' => CategoryRefResource::collection($this->categories->sortBy('name')->values()),
        ];
    }
}
