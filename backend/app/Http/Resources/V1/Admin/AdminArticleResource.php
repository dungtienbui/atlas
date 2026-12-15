<?php

namespace App\Http\Resources\V1\Admin;

use App\Models\Article;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * OpenAPI schema: AdminArticle.
 *
 * @mixin Article
 */
class AdminArticleResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'place_id' => $this->place_id,
            'cover_media_id' => $this->cover_media_id,
            'title' => $this->title,
            'slug' => $this->slug,
            'article_type' => $this->article_type,
            'excerpt' => $this->excerpt,
            'content' => $this->content,
            'status' => $this->status,
            'published_at' => $this->published_at?->toIso8601String(),
            'category_ids' => $this->categories->pluck('id')->sort()->values()->all(),
            'source_ids' => $this->sources->pluck('id')->sort()->values()->all(),
            'media' => $this->media->map(fn (Media $media) => [
                'media_id' => $media->id,
                'role' => $media->pivot->role,
                'position' => $media->pivot->position,
                'caption' => $media->pivot->caption,
            ])->values()->all(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
