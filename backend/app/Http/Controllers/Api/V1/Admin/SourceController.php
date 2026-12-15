<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Concerns\RespondsWithPagination;
use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Admin\AdminListRequest;
use App\Http\Requests\V1\Admin\SourceRequest;
use App\Http\Resources\V1\Admin\AdminSourceResource;
use App\Models\Source;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

/**
 * CMS management of reference sources. Contract: docs/api/openapi.yaml (tag: Admin Sources).
 */
class SourceController extends Controller
{
    use RespondsWithPagination;

    /** GET /api/v1/admin/sources */
    public function index(AdminListRequest $request): JsonResponse
    {
        $query = Source::query();

        if ($pattern = $request->likePattern()) {
            $query->where('title', 'like', $pattern);
        }

        $sources = $query->orderBy('title')->orderBy('id')->paginate($request->perPage());

        return $this->paginated($request, $sources, AdminSourceResource::class);
    }

    /** POST /api/v1/admin/sources */
    public function store(SourceRequest $request): JsonResponse
    {
        $source = Source::create($request->validated());

        return (new AdminSourceResource($source))->response()->setStatusCode(201);
    }

    /** PUT /api/v1/admin/sources/{id} */
    public function update(SourceRequest $request, int $id): AdminSourceResource
    {
        $source = Source::findOrFail($id);
        $source->update($request->validated());

        return new AdminSourceResource($source);
    }

    /** DELETE /api/v1/admin/sources/{id} */
    public function destroy(int $id): Response|JsonResponse
    {
        $source = Source::findOrFail($id);

        if (DB::table('article_source')->where('source_id', $source->id)->exists()) {
            return response()->json(['message' => 'This source is still in use.'], 409);
        }

        $source->delete();

        return response()->noContent();
    }
}
