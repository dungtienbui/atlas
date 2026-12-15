<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Region;
use Illuminate\Http\JsonResponse;

/**
 * Regions with their ids, for the place form of the CMS (PlaceInput.region_id).
 * Contract: docs/api/openapi.yaml (adminListRegions). Read-only, not paginated.
 */
class RegionController extends Controller
{
    /** GET /api/v1/admin/regions */
    public function index(): JsonResponse
    {
        $regions = Region::query()
            ->orderBy('parent_id')
            ->orderBy('name')
            ->get(['id', 'parent_id', 'name', 'slug', 'level']);

        return response()->json(['data' => $regions->map(fn (Region $region) => [
            'id' => $region->id,
            'parent_id' => $region->parent_id,
            'name' => $region->name,
            'slug' => $region->slug,
            'level' => $region->level,
        ])->values()]);
    }
}
