<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\CategoryScope;
use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Admin\CategoryRequest;
use App\Http\Resources\V1\Admin\AdminCategoryResource;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

/**
 * CMS management of categories (FR06). Contract: docs/api/openapi.yaml (tag: Admin Categories).
 */
class CategoryController extends Controller
{
    /** GET /api/v1/admin/categories — not paginated. */
    public function index(): AnonymousResourceCollection
    {
        return AdminCategoryResource::collection(
            Category::query()->orderBy('name')->orderBy('id')->get(),
        );
    }

    /** POST /api/v1/admin/categories */
    public function store(CategoryRequest $request): JsonResponse
    {
        $category = Category::create($request->validated());

        return (new AdminCategoryResource($category))->response()->setStatusCode(201);
    }

    /** PUT /api/v1/admin/categories/{id} */
    public function update(CategoryRequest $request, int $id): AdminCategoryResource
    {
        $category = Category::findOrFail($id);
        $data = $request->validated();
        $scope = CategoryScope::from($data['applies_to']);

        // Narrowing applies_to must not invalidate existing assignments.
        if ($scope === CategoryScope::Place && $category->articles()->exists()) {
            throw ValidationException::withMessages([
                'applies_to' => ['This category is still assigned to articles.'],
            ]);
        }

        if ($scope === CategoryScope::Article && $category->places()->exists()) {
            throw ValidationException::withMessages([
                'applies_to' => ['This category is still assigned to places.'],
            ]);
        }

        $category->update($data);

        return new AdminCategoryResource($category);
    }

    /** DELETE /api/v1/admin/categories/{id} */
    public function destroy(int $id): Response|JsonResponse
    {
        $category = Category::findOrFail($id);

        if ($category->places()->exists() || $category->articles()->exists()) {
            return response()->json(['message' => 'This category is still in use.'], 409);
        }

        $category->delete();

        return response()->noContent();
    }
}
