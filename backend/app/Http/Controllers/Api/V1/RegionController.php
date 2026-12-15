<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\V1\ListPlacesRequest;
use App\Http\Requests\V1\ListRegionsRequest;
use App\Http\Requests\V1\PaginatedRequest;
use App\Http\Resources\V1\PlaceSummaryResource;
use App\Http\Resources\V1\RegionResource;
use App\Models\Region;
use App\Services\PublicPlaceQuery;
use Illuminate\Http\JsonResponse;

/**
 * Public regions. Contract: docs/api/openapi.yaml (tag: Regions).
 */
class RegionController extends PublicApiController
{
    /** GET /api/v1/regions */
    public function index(ListRegionsRequest $request): JsonResponse
    {
        $parentSlug = $request->validated('parent');

        $regions = Region::query()
            ->with('parent:id,slug')
            ->when(
                $parentSlug,
                fn ($query) => $query->whereHas('parent', fn ($parent) => $parent->where('slug', $parentSlug)),
                fn ($query) => $query->whereNull('parent_id'),
            )
            ->orderBy('name')
            ->orderBy('id')
            ->paginate($request->perPage());

        return $this->paginated($request, $regions, RegionResource::class);
    }

    /** GET /api/v1/regions/{slug} */
    public function show(string $slug): RegionResource
    {
        return new RegionResource(Region::with('parent:id,slug')->where('slug', $slug)->firstOrFail());
    }

    /** GET /api/v1/regions/{slug}/children */
    public function children(PaginatedRequest $request, string $slug): JsonResponse
    {
        $region = Region::where('slug', $slug)->firstOrFail();

        $children = $region->children()
            ->orderBy('name')
            ->orderBy('id')
            ->paginate($request->perPage());
        $children->getCollection()->each->setRelation('parent', $region);

        return $this->paginated($request, $children, RegionResource::class);
    }

    /** GET /api/v1/regions/{slug}/places */
    public function places(ListPlacesRequest $request, string $slug, PublicPlaceQuery $places): JsonResponse
    {
        $region = Region::where('slug', $slug)->firstOrFail();

        $result = $places->build(
            region: $region,
            categorySlug: $request->validated('category'),
        )->paginate($request->perPage());

        return $this->paginated($request, $result, PlaceSummaryResource::class);
    }
}
