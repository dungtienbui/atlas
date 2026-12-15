<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\PublishStatus;
use App\Http\Controllers\Concerns\RespondsWithPagination;
use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Admin\AdminListRequest;
use App\Http\Requests\V1\Admin\PlaceRequest;
use App\Http\Resources\V1\Admin\AdminPlaceResource;
use App\Models\Place;
use App\Services\ContentPublishRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/**
 * CMS management of places (FR06, AC07). Contract: docs/api/openapi.yaml (tag: Admin Places).
 * Places are always created as draft; status changes only via publish/unpublish.
 */
class PlaceController extends Controller
{
    use RespondsWithPagination;

    public function __construct(private readonly ContentPublishRules $rules) {}

    /** GET /api/v1/admin/places */
    public function index(AdminListRequest $request): JsonResponse
    {
        $query = Place::query()->with('categories:id');

        if ($status = $request->validated('status')) {
            $query->where('status', $status);
        }

        if ($pattern = $request->likePattern()) {
            $query->where('name', 'like', $pattern);
        }

        $places = $query->orderByDesc('updated_at')->orderByDesc('id')->paginate($request->perPage());

        return $this->paginated($request, $places, AdminPlaceResource::class);
    }

    /** POST /api/v1/admin/places */
    public function store(PlaceRequest $request): JsonResponse
    {
        $place = DB::transaction(function () use ($request) {
            $userId = $request->user()?->id;
            $place = Place::create([
                ...Arr::except($request->validated(), ['category_ids']),
                'status' => PublishStatus::Draft,
                'created_by' => $userId,
                'updated_by' => $userId,
            ]);
            $place->categories()->sync($request->validated('category_ids', []));

            return $place;
        });

        return (new AdminPlaceResource($place->load('categories:id')))->response()->setStatusCode(201);
    }

    /** GET /api/v1/admin/places/{id} */
    public function show(int $id): AdminPlaceResource
    {
        return new AdminPlaceResource(Place::with('categories:id')->findOrFail($id));
    }

    /** PUT /api/v1/admin/places/{id} */
    public function update(PlaceRequest $request, int $id): AdminPlaceResource
    {
        $place = Place::findOrFail($id);

        DB::transaction(function () use ($request, $place) {
            $place->update([
                ...Arr::except($request->validated(), ['category_ids']),
                'updated_by' => $request->user()?->id,
            ]);
            if ($request->has('category_ids')) {
                $place->categories()->sync($request->validated('category_ids', []));
            }

            // A published place must stay publishable; the transaction rolls back otherwise.
            if ($place->status === PublishStatus::Published) {
                $this->rules->assertPlaceCanPublish($place->refresh());
            }
        });

        return new AdminPlaceResource($place->refresh()->load('categories:id'));
    }

    /** DELETE /api/v1/admin/places/{id} */
    public function destroy(int $id): Response|JsonResponse
    {
        $place = Place::findOrFail($id);

        if ($place->articles()->exists()) {
            return response()->json(['message' => 'This place still has articles.'], 409);
        }

        DB::transaction(function () use ($place) {
            // Detach so categories can still be deleted later (foreign keys are RESTRICT).
            $place->categories()->detach();
            $place->delete();
        });

        return response()->noContent();
    }

    /** POST /api/v1/admin/places/{id}/publish */
    public function publish(int $id): AdminPlaceResource
    {
        $place = Place::findOrFail($id);
        $this->rules->assertPlaceCanPublish($place);

        $place->update([
            'status' => PublishStatus::Published,
            'published_at' => $place->published_at ?? now(),
            'updated_by' => request()->user()?->id,
        ]);

        return new AdminPlaceResource($place->load('categories:id'));
    }

    /** POST /api/v1/admin/places/{id}/unpublish */
    public function unpublish(int $id): AdminPlaceResource
    {
        $place = Place::findOrFail($id);
        $place->update([
            'status' => PublishStatus::Draft,
            'updated_by' => request()->user()?->id,
        ]);

        return new AdminPlaceResource($place->load('categories:id'));
    }
}
