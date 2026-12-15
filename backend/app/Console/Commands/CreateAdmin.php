<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

/**
 * Creates a CMS admin. The password is typed at the prompt and is never stored in the repository.
 */
class CreateAdmin extends Command
{
    protected $signature = 'atlas:create-admin {email : Admin email} {--name= : Display name (defaults to the email)}';

    protected $description = 'Create a CMS admin account (password is prompted, not passed as an argument)';

    public function handle(): int
    {
        $email = (string) $this->argument('email');
        $name = (string) ($this->option('name') ?: $email);
        $password = (string) $this->secret('Password (min 12 characters)');
        $confirmation = (string) $this->secret('Confirm password');

        $validator = Validator::make(
            ['email' => $email, 'name' => $name, 'password' => $password, 'password_confirmation' => $confirmation],
            [
                'email' => ['required', 'email', 'max:255', 'unique:users,email'],
                'name' => ['required', 'string', 'max:255'],
                'password' => ['required', 'string', 'min:12', 'confirmed'],
            ],
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        $user = User::create(['name' => $name, 'email' => $email, 'password' => $password]);

        $this->info("Admin #{$user->id} <{$user->email}> created.");

        return self::SUCCESS;
    }
}
