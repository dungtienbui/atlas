<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * Local CMS login: test@example.com / password. Every user is a CMS admin,
 * so this seeder refuses to run outside local and testing; production admins
 * are created with `php artisan atlas:create-admin`. Safe to run more than once.
 */
class UserSeeder extends Seeder
{
    public const EMAIL = 'test@example.com';

    public const PASSWORD = 'password';

    public function run(): void
    {
        if (! app()->environment(['local', 'testing'])) {
            throw new RuntimeException('UserSeeder only runs in local and testing. Use atlas:create-admin instead.');
        }

        User::updateOrCreate(
            ['email' => self::EMAIL],
            ['name' => 'Test User', 'password' => self::PASSWORD],
        );
    }
}
