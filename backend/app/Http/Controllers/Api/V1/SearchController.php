<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\V1\SearchRequest;
use App\Http\Resources\V1\SearchResultResource;
use App\Services\PublicSearch;
use Illuminate\Http\JsonResponse;

/**
 * Public keyword search. Contract: docs/api/openapi.yaml (tag: Search).
 */
class SearchController extends PublicApiController
{
    /** GET /api/v1/search */
    public function __invoke(SearchRequest $request, PublicSearch $search): JsonResponse
    {
        $results = $search->search($request->searchTerm(), $request->type(), $request->perPage());

        return $this->paginated($request, $results, SearchResultResource::class);
    }
}
