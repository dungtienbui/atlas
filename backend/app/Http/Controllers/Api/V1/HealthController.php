<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * GET /api/v1/health — reports whether the API and its database are reachable.
 *
 * Contract: docs/api/openapi.yaml (operationId: getHealth).
 */
class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        try {
            DB::select('SELECT 1');
        } catch (Throwable $e) {
            Log::error('Health check: database unreachable', [
                'exception' => $e::class,
                'error' => $e->getMessage(),
            ]);

            return response()->json(['message' => 'Database unreachable.'], 503);
        }

        return response()->json([
            'data' => [
                'status' => 'ok',
                'database' => 'ok',
            ],
        ]);
    }
}
