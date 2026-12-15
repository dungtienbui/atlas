<?php

namespace Tests\Feature\Api\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AdminAuthTest extends TestCase
{
    use RefreshDatabase;

    /** Requests from the SPA origin get the Sanctum session middleware. */
    private const SPA = ['Origin' => 'http://localhost:5173', 'Accept' => 'application/json'];

    /**
     * @return array<string, array{string, string}>
     */
    public static function protectedRoutes(): array
    {
        return [
            'logout' => ['POST', '/api/v1/admin/auth/logout'],
            'me' => ['GET', '/api/v1/admin/auth/me'],
            'list categories' => ['GET', '/api/v1/admin/categories'],
            'create category' => ['POST', '/api/v1/admin/categories'],
            'update category' => ['PUT', '/api/v1/admin/categories/1'],
            'delete category' => ['DELETE', '/api/v1/admin/categories/1'],
            'list regions' => ['GET', '/api/v1/admin/regions'],
            'list places' => ['GET', '/api/v1/admin/places'],
            'create places' => ['POST', '/api/v1/admin/places'],
            'show places' => ['GET', '/api/v1/admin/places/1'],
            'update places' => ['PUT', '/api/v1/admin/places/1'],
            'delete places' => ['DELETE', '/api/v1/admin/places/1'],
            'publish places' => ['POST', '/api/v1/admin/places/1/publish'],
            'unpublish places' => ['POST', '/api/v1/admin/places/1/unpublish'],
            'list articles' => ['GET', '/api/v1/admin/articles'],
            'create articles' => ['POST', '/api/v1/admin/articles'],
            'show articles' => ['GET', '/api/v1/admin/articles/1'],
            'update articles' => ['PUT', '/api/v1/admin/articles/1'],
            'delete articles' => ['DELETE', '/api/v1/admin/articles/1'],
            'publish articles' => ['POST', '/api/v1/admin/articles/1/publish'],
            'unpublish articles' => ['POST', '/api/v1/admin/articles/1/unpublish'],
            'list sources' => ['GET', '/api/v1/admin/sources'],
            'create sources' => ['POST', '/api/v1/admin/sources'],
            'update sources' => ['PUT', '/api/v1/admin/sources/1'],
            'delete sources' => ['DELETE', '/api/v1/admin/sources/1'],
            'list media' => ['GET', '/api/v1/admin/media'],
            'create media' => ['POST', '/api/v1/admin/media'],
            'update media' => ['PUT', '/api/v1/admin/media/1'],
            'delete media' => ['DELETE', '/api/v1/admin/media/1'],
        ];
    }

    #[DataProvider('protectedRoutes')]
    public function test_admin_routes_require_authentication(string $method, string $uri): void
    {
        $this->json($method, $uri)
            ->assertUnauthorized()
            ->assertExactJson(['message' => 'Unauthenticated.']);
    }

    public function test_admin_routes_return_401_without_accept_json(): void
    {
        $this->get('/api/v1/admin/auth/me')->assertUnauthorized();
    }

    public function test_admin_can_log_in_read_me_and_log_out(): void
    {
        $user = User::factory()->create(['email' => 'admin@example.com', 'password' => 'correct-horse-battery']);

        $this->withHeaders(self::SPA)
            ->postJson('/api/v1/admin/auth/login', ['email' => 'admin@example.com', 'password' => 'correct-horse-battery'])
            ->assertOk()
            ->assertExactJson(['data' => ['id' => $user->id, 'name' => $user->name, 'email' => 'admin@example.com']]);

        $this->assertAuthenticatedAs($user, 'web');

        $this->withHeaders(self::SPA)->getJson('/api/v1/admin/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'admin@example.com');

        $this->withHeaders(self::SPA)->postJson('/api/v1/admin/auth/logout')->assertNoContent();

        $this->assertGuest('web');
    }

    public function test_login_rejects_wrong_password(): void
    {
        User::factory()->create(['email' => 'admin@example.com', 'password' => 'correct-horse-battery']);

        $this->withHeaders(self::SPA)
            ->postJson('/api/v1/admin/auth/login', ['email' => 'admin@example.com', 'password' => 'wrong'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');

        $this->assertGuest('web');
    }

    public function test_login_is_rate_limited(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->withHeaders(self::SPA)
                ->postJson('/api/v1/admin/auth/login', ['email' => 'x@example.com', 'password' => 'wrong'])
                ->assertUnprocessable();
        }

        $this->withHeaders(self::SPA)
            ->postJson('/api/v1/admin/auth/login', ['email' => 'x@example.com', 'password' => 'wrong'])
            ->assertTooManyRequests();
    }

    public function test_there_is_no_public_registration(): void
    {
        $this->postJson('/api/v1/admin/auth/register', [])->assertNotFound();
    }

    public function test_create_admin_command_prompts_for_password(): void
    {
        $this->artisan('atlas:create-admin', ['email' => 'new@example.com', '--name' => 'New Admin'])
            ->expectsQuestion('Password (min 12 characters)', 'a-very-long-secret')
            ->expectsQuestion('Confirm password', 'a-very-long-secret')
            ->assertSuccessful();

        $this->assertDatabaseHas('users', ['email' => 'new@example.com', 'name' => 'New Admin']);
    }

    public function test_create_admin_command_rejects_short_password(): void
    {
        $this->artisan('atlas:create-admin', ['email' => 'new@example.com'])
            ->expectsQuestion('Password (min 12 characters)', 'short')
            ->expectsQuestion('Confirm password', 'short')
            ->assertFailed();

        $this->assertDatabaseMissing('users', ['email' => 'new@example.com']);
    }
}
