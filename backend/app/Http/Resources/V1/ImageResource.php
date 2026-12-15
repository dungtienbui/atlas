<?php

namespace App\Http\Resources\V1;

use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/**
 * Public image (OpenAPI schema: Image).
 *
 * @mixin Media
 */
class ImageResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'url' => Storage::disk($this->disk)->url($this->path),
            'alt_text' => $this->alt_text,
            'width' => $this->width,
            'height' => $this->height,
            'credit' => (string) $this->credit,
            'license' => (string) $this->license,
            'source_url' => $this->source_url,
        ];
    }
}
