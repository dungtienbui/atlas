<?php

namespace App\Http\Requests\V1\Admin;

use Illuminate\Foundation\Http\FormRequest;

/**
 * OpenAPI schema: MediaMetadataInput.
 */
class MediaMetadataRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public static function metadataRules(): array
    {
        return [
            'alt_text' => ['nullable', 'string', 'max:255'],
            'credit' => ['nullable', 'string', 'max:255'],
            'license' => ['nullable', 'string', 'max:255'],
            'source_url' => ['nullable', 'url:http,https', 'max:2048'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return self::metadataRules();
    }
}
