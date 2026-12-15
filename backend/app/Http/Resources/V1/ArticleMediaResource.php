<?php

namespace App\Http\Resources\V1;

use App\Models\Media;
use Illuminate\Http\Request;

/**
 * Media attached to an article (OpenAPI schema: ArticleMedia).
 *
 * @mixin Media
 */
class ArticleMediaResource extends ImageResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'media_id' => $this->id,
            ...parent::toArray($request),
            'role' => $this->pivot->role,
            'position' => $this->pivot->position,
            'caption' => $this->pivot->caption,
        ];
    }
}
