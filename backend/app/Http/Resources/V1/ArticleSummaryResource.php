<?php

namespace App\Http\Resources\V1;

use App\Models\Article;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Article summary (OpenAPI schema: ArticleSummary). Expects `coverMedia` to be loaded.
 *
 * @mixin Article
 */
class ArticleSummaryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'slug' => $this->slug,
            'title' => $this->title,
            'article_type' => $this->article_type,
            'excerpt' => (string) $this->excerpt,
            'cover' => $this->coverMedia ? new ImageResource($this->coverMedia) : null,
            'published_at' => $this->published_at?->toIso8601ZuluString(),
        ];
    }
}
