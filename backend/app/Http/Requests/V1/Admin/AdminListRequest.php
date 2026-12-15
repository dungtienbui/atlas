<?php

namespace App\Http\Requests\V1\Admin;

use App\Enums\PublishStatus;
use App\Http\Requests\V1\PaginatedRequest;
use Illuminate\Validation\Rule;

/**
 * Admin list filters: `status`, `q` (substring of name/title), `page`, `per_page`.
 */
class AdminListRequest extends PaginatedRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'status' => ['sometimes', Rule::enum(PublishStatus::class)],
            'q' => ['sometimes', 'nullable', 'string', 'max:100'],
            'place_id' => ['sometimes', 'integer', 'min:1'],
            'type' => ['sometimes', Rule::in(['overview', 'detail'])],
        ];
    }

    /** `q` escaped for a LIKE pattern, or null when empty. */
    public function likePattern(): ?string
    {
        $q = trim((string) $this->validated('q', ''));

        return $q === '' ? null : '%'.addcslashes($q, '\\%_').'%';
    }
}
