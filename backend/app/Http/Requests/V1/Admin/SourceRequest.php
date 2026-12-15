<?php

namespace App\Http\Requests\V1\Admin;

use App\Enums\SourceType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * OpenAPI schema: SourceInput. A website source needs a url.
 */
class SourceRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'source_type' => ['required', Rule::enum(SourceType::class)],
            'url' => ['nullable', 'required_if:source_type,website', 'url:http,https', 'max:2048'],
            'publisher' => ['nullable', 'string', 'max:255'],
            'published_at' => ['nullable', 'date_format:Y-m-d'],
        ];
    }
}
