<?php

namespace App\Http\Resources\V1;

use App\Models\Source;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public source (OpenAPI schema: Source). `metadata` is internal and not exposed.
 *
 * @mixin Source
 */
class SourceResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'source_type' => $this->source_type,
            'url' => $this->url,
            'publisher' => $this->publisher,
            'published_at' => $this->published_at?->toDateString(),
        ];
    }
}
