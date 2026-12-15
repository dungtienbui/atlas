<?php

namespace App\Http\Requests\V1\Admin;

use App\Enums\CategoryScope;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * OpenAPI schema: CategoryInput (create and full update).
 */
class CategoryRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $id = $this->route('id');

        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => [
                'required', 'string', 'max:255', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('categories', 'slug')->ignore($id),
            ],
            'applies_to' => ['required', Rule::enum(CategoryScope::class)],
        ];
    }
}
