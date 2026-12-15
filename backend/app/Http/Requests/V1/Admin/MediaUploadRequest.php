<?php

namespace App\Http\Requests\V1\Admin;

use Illuminate\Foundation\Http\FormRequest;

/**
 * POST /api/v1/admin/media (multipart). `mimetypes` reads the MIME type from
 * the file content (finfo), not from the client's extension or header.
 */
class MediaUploadRequest extends FormRequest
{
    public const MAX_KILOBYTES = 5120;

    public const MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'mimetypes:'.implode(',', self::MIME_TYPES), 'max:'.self::MAX_KILOBYTES],
            ...MediaMetadataRequest::metadataRules(),
        ];
    }
}
