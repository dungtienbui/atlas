<?php

namespace App\Http\Requests\V1\Admin;

use App\Enums\ArticleMediaRole;
use App\Enums\ArticleType;
use App\Enums\CategoryScope;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * OpenAPI schema: ArticleInput (create and full update). Status is never set here.
 * Rules for a draft only (Content Model Specification 1.0, §2); publish rules
 * live in App\Services\ContentPublishRules.
 */
class ArticleRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'place_id' => ['required', 'integer', Rule::exists('places', 'id')->whereNull('deleted_at')],
            'cover_media_id' => ['nullable', 'integer', Rule::exists('media', 'id')],
            'title' => ['required', 'string', 'max:255'],
            'slug' => [
                'required', 'string', 'max:255', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('articles', 'slug')->ignore($this->route('id')),
            ],
            'article_type' => ['required', Rule::enum(ArticleType::class)],
            'excerpt' => ['nullable', 'string', 'max:255'],
            'content' => ['nullable', 'string', 'max:200000'],
            'category_ids' => ['sometimes', 'array'],
            'category_ids.*' => [
                'integer', 'distinct',
                Rule::exists('categories', 'id')->whereIn('applies_to', [CategoryScope::Article->value, CategoryScope::Both->value]),
            ],
            'source_ids' => ['sometimes', 'array'],
            'source_ids.*' => ['integer', 'distinct', Rule::exists('sources', 'id')],
            'media' => ['sometimes', 'array', 'max:50'],
            'media.*.media_id' => ['required', 'integer', 'distinct', Rule::exists('media', 'id')],
            'media.*.role' => ['sometimes', Rule::enum(ArticleMediaRole::class)],
            'media.*.position' => ['sometimes', 'integer', 'min:0', 'max:65535'],
            'media.*.caption' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'category_ids.*.exists' => 'The category must exist and apply to articles.',
            'place_id.exists' => 'The place does not exist or was deleted.',
        ];
    }
}
