<?php

use App\Http\Controllers\Api\V1\Admin\AuthController as AdminAuthController;
use App\Http\Controllers\Api\V1\Admin\CategoryController as AdminCategoryController;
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
        });
    });
});
