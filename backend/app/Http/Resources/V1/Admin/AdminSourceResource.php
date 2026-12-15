<?php

namespace App\Http\Resources\V1\Admin;

use App\Http\Resources\V1\SourceResource;
use App\Models\Source;
use Illuminate\Http\Request;

/**
 * OpenAPI schema: AdminSource (Source + audit fields).
 *
 * @mixin Source
 */
class AdminSourceResource extends SourceResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
