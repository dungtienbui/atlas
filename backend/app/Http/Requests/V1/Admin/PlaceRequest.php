<?php

namespace App\Http\Requests\V1\Admin;

use App\Enums\CategoryScope;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * OpenAPI schema: PlaceInput (create and full update). Status is never set here.
 */
class PlaceRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'region_id' => ['required', 'integer', Rule::exists('regions', 'id')],
            'cover_media_id' => ['nullable', 'integer', Rule::exists('media', 'id')],
            'name' => ['required', 'string', 'max:255'],
            'slug' => [
                'required', 'string', 'max:255', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                // The unique index also covers soft-deleted places.
                Rule::unique('places', 'slug')->ignore($this->route('id')),
            ],
            'short_description' => ['required', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:255'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'category_ids' => ['sometimes', 'array'],
            'category_ids.*' => [
                'integer', 'distinct',
                Rule::exists('categories', 'id')->whereIn('applies_to', [CategoryScope::Place->value, CategoryScope::Both->value]),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'category_ids.*.exists' => 'The category must exist and apply to places.',
        ];
    }
}
