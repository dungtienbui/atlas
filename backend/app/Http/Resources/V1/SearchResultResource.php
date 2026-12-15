<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One search hit (OpenAPI schema: SearchResult). Wraps the plain row built by
 * App\Services\PublicSearch.
 */
class SearchResultResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'type' => $this->resource->type,
            'slug' => $this->resource->slug,
            'title' => $this->resource->title,
            'snippet' => $this->resource->snippet,
            'place_slug' => $this->resource->place_slug,
        ];
    }
}
