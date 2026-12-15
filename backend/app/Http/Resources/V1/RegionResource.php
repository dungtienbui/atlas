<?php

namespace App\Http\Resources\V1;

use App\Models\Region;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public region (OpenAPI schema: Region). Expects `parent` to be loaded.
 *
 * @mixin Region
 */
class RegionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'slug' => $this->slug,
            'name' => $this->name,
            'level' => $this->level,
            'parent_slug' => $this->parent?->slug,
            'center' => [
                'latitude' => (float) $this->center_latitude,
                'longitude' => (float) $this->center_longitude,
            ],
            'default_zoom' => $this->default_zoom,
        ];
    }
}
