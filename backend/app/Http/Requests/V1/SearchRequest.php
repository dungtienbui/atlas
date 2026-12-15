<?php

namespace App\Http\Requests\V1;

use Illuminate\Validation\Rule;

/**
 * GET /api/v1/search — `q` (2–100 characters) and `type` (all|place|article, default all).
 */
class SearchRequest extends PaginatedRequest
{
    public const TYPES = ['all', 'place', 'article'];

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('q'))) {
            $this->merge(['q' => trim(preg_replace('/\s+/u', ' ', $this->input('q')) ?? '')]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'q' => ['required', 'string', 'min:2', 'max:100'],
            'type' => ['sometimes', Rule::in(self::TYPES)],
        ];
    }

    public function searchTerm(): string
    {
        return (string) $this->validated('q');
    }

    public function type(): string
    {
        return (string) $this->validated('type', 'all');
    }
}
