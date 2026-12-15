<?php

namespace App\Http\Resources\V1;

use App\Models\Article;
use Illuminate\Http\Request;

/**
 * Article detail with Markdown content (OpenAPI schema: ArticleDetail).
 * Expects `place`, `coverMedia`, `categories`, `sources` and `media` to be loaded.
 *
 * @mixin Article
 */
class ArticleDetailResource extends ArticleSummaryResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'content' => (string) $this->content,
            'place' => [
                'slug' => $this->place->slug,
                'name' => $this->place->name,
            ],
            'categories' => CategoryRefResource::collection($this->categories->sortBy('name')->values()),
            'sources' => SourceResource::collection($this->sourcesInCitationOrder()),
            'media' => ArticleMediaResource::collection($this->media),
        ];
    }
}
