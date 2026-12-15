<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\V1\Admin\LoginRequest;
use App\Http\Resources\V1\Admin\AdminUserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

/**
 * CMS admin session auth via Laravel Sanctum SPA cookies.
 * Contract: docs/api/openapi.yaml (tag: Admin Auth). There is no public registration:
 * admins are created with `php artisan atlas:create-admin`.
 */
class AuthController extends Controller
{
    /** POST /api/v1/admin/auth/login */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();

        if (! Auth::guard('web')->attempt($credentials)) {
            throw ValidationException::withMessages([
                'email' => [__('auth.failed')],
            ]);
        }

        // The session exists only for stateful (SANCTUM_STATEFUL_DOMAINS) requests.
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return (new AdminUserResource(Auth::guard('web')->user()))
            ->response()
            ->setStatusCode(200);
    }

    /** POST /api/v1/admin/auth/logout */
    public function logout(Request $request): Response
    {
        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->noContent();
    }

    /** GET /api/v1/admin/auth/me */
    public function me(Request $request): AdminUserResource
    {
        return new AdminUserResource($request->user());
    }
}
