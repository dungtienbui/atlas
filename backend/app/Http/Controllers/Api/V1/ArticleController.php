<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\V1\ArticleDetailResource;
use App\Http\Resources\V1\SourceResource;
use App\Models\Article;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Public articles. Contract: docs/api/openapi.yaml (tag: Articles).
 */
class ArticleController extends PublicApiController
{
    /** GET /api/v1/articles/{slug} */
    public function show(string $slug): ArticleDetailResource
    {
        $article = Article::publiclyVisible()
            ->with(['place:id,slug,name', 'coverMedia', 'categories', 'sources', 'media'])
            ->where('slug', $slug)
            ->firstOrFail();

        return new ArticleDetailResource($article);
    }

    /** GET /api/v1/articles/{slug}/sources — not paginated, in citation order. */
    public function sources(string $slug): AnonymousResourceCollection
    {
        $article = Article::publiclyVisible()
            ->with('sources')
            ->where('slug', $slug)
            ->firstOrFail();

        return SourceResource::collection($article->sourcesInCitationOrder());
    }
}
