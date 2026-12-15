<?php

namespace App\Http\Requests\V1;

/**
 * GET /api/v1/regions — optional `parent` region slug.
 */
class ListRegionsRequest extends PaginatedRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'parent' => ['sometimes', 'string', 'max:255', 'exists:regions,slug'],
        ];
    }
}
