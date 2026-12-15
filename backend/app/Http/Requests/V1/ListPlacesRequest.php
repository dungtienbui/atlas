<?php

namespace App\Http\Requests\V1;

use Illuminate\Validation\Validator;

/**
 * GET /api/v1/places and /api/v1/regions/{slug}/places.
 *
 * Filters: `region` (slug), `category` (slug), `bbox` ("south,west,north,east").
 */
class ListPlacesRequest extends PaginatedRequest
{
    private const BBOX_PATTERN = '/^-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?$/';

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'region' => ['sometimes', 'string', 'max:255', 'exists:regions,slug'],
            'category' => ['sometimes', 'string', 'max:255', 'exists:categories,slug'],
            'bbox' => ['sometimes', 'string', 'max:100', 'regex:'.self::BBOX_PATTERN],
        ];
    }

    /**
     * Range checks for bbox once its format is valid.
     *
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->has('bbox') || ! $this->filled('bbox')) {
                    return;
                }

                [$south, $west, $north, $east] = array_map('floatval', explode(',', (string) $this->input('bbox')));

                $inRange = $south >= -90 && $north <= 90 && $west >= -180 && $east <= 180;
                if (! $inRange || $south > $north || $west > $east) {
                    $validator->errors()->add(
                        'bbox',
                        'The bbox must be "south,west,north,east" with -90 ≤ south ≤ north ≤ 90 and -180 ≤ west ≤ east ≤ 180.',
                    );
                }
            },
        ];
    }

    /**
     * @return array{south: float, west: float, north: float, east: float}|null
     */
    public function bbox(): ?array
    {
        if (! $this->filled('bbox')) {
            return null;
        }

        [$south, $west, $north, $east] = array_map('floatval', explode(',', (string) $this->validated('bbox')));

        return compact('south', 'west', 'north', 'east');
    }
}
