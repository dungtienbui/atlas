<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ArticleType;
use App\Http\Requests\V1\ListPlaceArticlesRequest;
use App\Http\Requests\V1\ListPlacesRequest;
use App\Http\Resources\V1\ArticleSummaryResource;
use App\Http\Resources\V1\PlaceDetailResource;
use App\Http\Resources\V1\PlaceSummaryResource;
use App\Models\Article;
use App\Models\Place;
use App\Models\Region;
use App\Services\PublicPlaceQuery;
use Illuminate\Http\JsonResponse;

/**
 * Public places. Contract: docs/api/openapi.yaml (tag: Places).
 */
class PlaceController extends PublicApiController
{
    /** GET /api/v1/places */
    public function index(ListPlacesRequest $request, PublicPlaceQuery $places): JsonResponse
    {
        $regionSlug = $request->validated('region');

        $result = $places->build(
            region: $regionSlug ? Region::where('slug', $regionSlug)->firstOrFail() : null,
            categorySlug: $request->validated('category'),
            bbox: $request->bbox(),
        )->paginate($request->perPage());

        return $this->paginated($request, $result, PlaceSummaryResource::class);
    }

    /** GET /api/v1/places/{slug} */
    public function show(string $slug): PlaceDetailResource
    {
        $place = Place::published()
            ->with(['region:id,slug,name', 'coverMedia', 'categories'])
            ->addSelect([
                'overview_slug' => Article::select('slug')
                    ->whereColumn('articles.place_id', 'places.id')
                    ->where('article_type', ArticleType::Overview)
                    ->publiclyVisible()
                    ->limit(1),
            ])
            ->where('slug', $slug)
            ->firstOrFail();

        return new PlaceDetailResource($place);
    }

    /** GET /api/v1/places/{slug}/articles */
    public function articles(ListPlaceArticlesRequest $request, string $slug): JsonResponse
    {
        $place = Place::published()->where('slug', $slug)->firstOrFail();
        $type = $request->validated('type');

        $articles = $place->articles()
            ->publiclyVisible()
            ->with('coverMedia')
            ->when($type, fn ($query) => $query->where('article_type', $type))
            // Overview first, then details by newest publication.
            ->orderByRaw('CASE WHEN article_type = ? THEN 0 ELSE 1 END', [ArticleType::Overview->value])
            ->orderByDesc('published_at')
            ->orderBy('id')
            ->paginate($request->perPage());

        return $this->paginated($request, $articles, ArticleSummaryResource::class);
    }
}
