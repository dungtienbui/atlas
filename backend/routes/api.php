<?php

use App\Http\Controllers\Api\V1\Admin\AuthController as AdminAuthController;
use App\Http\Controllers\Api\V1\Admin\ArticleController as AdminArticleController;
use App\Http\Controllers\Api\V1\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\V1\Admin\MediaController as AdminMediaController;
use App\Http\Controllers\Api\V1\Admin\PlaceController as AdminPlaceController;
use App\Http\Controllers\Api\V1\Admin\RegionController as AdminRegionController;
use App\Http\Controllers\Api\V1\Admin\SourceController as AdminSourceController;
use App\Http\Controllers\Api\V1\ArticleController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\PlaceController;
use App\Http\Controllers\Api\V1\RegionController;
use App\Http\Controllers\Api\V1\SearchController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('health', HealthController::class);

    // Public read-only API: published content only (docs/api/openapi.yaml).
    Route::middleware('throttle:public-api')->group(function () {
        Route::get('regions', [RegionController::class, 'index']);
        Route::get('regions/{slug}', [RegionController::class, 'show']);
        Route::get('regions/{slug}/children', [RegionController::class, 'children']);
        Route::get('regions/{slug}/places', [RegionController::class, 'places']);

        Route::get('places', [PlaceController::class, 'index']);
        Route::get('places/{slug}', [PlaceController::class, 'show']);
        Route::get('places/{slug}/articles', [PlaceController::class, 'articles']);

        Route::get('articles/{slug}', [ArticleController::class, 'show']);
        Route::get('articles/{slug}/sources', [ArticleController::class, 'sources']);

        Route::get('categories', [CategoryController::class, 'index']);
        Route::get('categories/{slug}', [CategoryController::class, 'show']);

        // Full-text search is the costliest public query: it has its own, lower limit.
        Route::get('search', SearchController::class)->middleware('throttle:search');
    });

    // CMS admin API: Sanctum SPA session (docs/api/openapi.yaml, sanctumSession).
    Route::prefix('admin')->group(function () {
        Route::post('auth/login', [AdminAuthController::class, 'login'])->middleware('throttle:admin-login');

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('auth/logout', [AdminAuthController::class, 'logout']);
            Route::get('auth/me', [AdminAuthController::class, 'me']);

            Route::get('categories', [AdminCategoryController::class, 'index']);
            Route::post('categories', [AdminCategoryController::class, 'store']);
            Route::put('categories/{id}', [AdminCategoryController::class, 'update'])->whereNumber('id');
            Route::delete('categories/{id}', [AdminCategoryController::class, 'destroy'])->whereNumber('id');

            Route::get('regions', [AdminRegionController::class, 'index']);

            Route::get('places', [AdminPlaceController::class, 'index']);
            Route::post('places', [AdminPlaceController::class, 'store']);
            Route::get('places/{id}', [AdminPlaceController::class, 'show'])->whereNumber('id');
            Route::put('places/{id}', [AdminPlaceController::class, 'update'])->whereNumber('id');
            Route::delete('places/{id}', [AdminPlaceController::class, 'destroy'])->whereNumber('id');
            Route::post('places/{id}/publish', [AdminPlaceController::class, 'publish'])->whereNumber('id');
            Route::post('places/{id}/unpublish', [AdminPlaceController::class, 'unpublish'])->whereNumber('id');

            Route::get('articles', [AdminArticleController::class, 'index']);
            Route::post('articles', [AdminArticleController::class, 'store']);
            Route::get('articles/{id}', [AdminArticleController::class, 'show'])->whereNumber('id');
            Route::put('articles/{id}', [AdminArticleController::class, 'update'])->whereNumber('id');
            Route::delete('articles/{id}', [AdminArticleController::class, 'destroy'])->whereNumber('id');
            Route::post('articles/{id}/publish', [AdminArticleController::class, 'publish'])->whereNumber('id');
            Route::post('articles/{id}/unpublish', [AdminArticleController::class, 'unpublish'])->whereNumber('id');

            Route::get('sources', [AdminSourceController::class, 'index']);
            Route::post('sources', [AdminSourceController::class, 'store']);
            Route::put('sources/{id}', [AdminSourceController::class, 'update'])->whereNumber('id');
            Route::delete('sources/{id}', [AdminSourceController::class, 'destroy'])->whereNumber('id');

            Route::get('media', [AdminMediaController::class, 'index']);
            Route::post('media', [AdminMediaController::class, 'store']);
            Route::put('media/{id}', [AdminMediaController::class, 'update'])->whereNumber('id');
            Route::delete('media/{id}', [AdminMediaController::class, 'destroy'])->whereNumber('id');
        });
    });
});
