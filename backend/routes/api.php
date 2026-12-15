<?php

use App\Http\Controllers\Api\V1\ArticleController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\PlaceController;
use App\Http\Controllers\Api\V1\RegionController;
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
    });
});
