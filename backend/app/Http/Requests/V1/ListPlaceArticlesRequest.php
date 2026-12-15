<?php

namespace App\Http\Requests\V1;

use App\Enums\ArticleType;
use Illuminate\Validation\Rule;

/**
 * GET /api/v1/places/{slug}/articles — optional `type` (overview|detail).
 */
class ListPlaceArticlesRequest extends PaginatedRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'type' => ['sometimes', Rule::enum(ArticleType::class)],
        ];
    }
}
