<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\CategoryScope;
use App\Http\Requests\V1\ListCategoriesRequest;
use App\Http\Resources\V1\CategoryResource;
use App\Models\Category;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Public categories. Contract: docs/api/openapi.yaml (tag: Categories).
 */
class CategoryController extends PublicApiController
{
    /** GET /api/v1/categories — not paginated. */
    public function index(ListCategoriesRequest $request): AnonymousResourceCollection
    {
        $appliesTo = $request->validated('applies_to');

        $categories = Category::query()
            ->when($appliesTo, fn ($query) => $query->whereIn('applies_to', [$appliesTo, CategoryScope::Both->value]))
            ->orderBy('name')
            ->orderBy('id')
            ->get();

        return CategoryResource::collection($categories);
    }

    /** GET /api/v1/categories/{slug} */
    public function show(string $slug): CategoryResource
    {
        return new CategoryResource(Category::where('slug', $slug)->firstOrFail());
    }
}
