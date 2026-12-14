<?php

namespace Tests\Feature;

use App\Models\LoginAttempt;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AuthRecoveryTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_cannot_assign_a_staff_role_or_expose_verification_code(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'New Customer',
            'email' => 'new-customer@example.test',
            'password' => 'StrongPassword123',
            'password_confirmation' => 'StrongPassword123',
            'role' => 'officer',
            'phone' => '+250788000000',
            'address' => 'Kigali, Rwanda',
            'date_of_birth' => '2000-01-01',
            'identification_number' => 'ID-TEST-001',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.role', 'customer')
            ->assertJsonPath('user.status', 'active')
            ->assertJsonPath('user.email_verified_at', null)
            ->assertJsonMissingPath('verification_code')
            ->assertJsonStructure(['token', 'user' => ['profile']]);
        $this->assertDatabaseHas('users', [
            'email' => 'new-customer@example.test',
            'role' => 'customer',
            'phone' => '+250788000000',
        ]);
        $this->assertDatabaseHas('user_profiles', [
            'address' => 'Kigali, Rwanda',
            'date_of_birth' => '2000-01-01 00:00:00',
            'identification_number' => 'ID-TEST-001',
        ]);
    }

    public function test_active_verified_user_can_log_in_and_attempt_is_recorded(): void
    {
        $user = User::factory()->create([
            'status' => 'active',
            'email_verified_at' => now(),
            'password' => Hash::make('ValidPassword123'),
        ]);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'ValidPassword123',
        ])->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonStructure(['token']);

        $this->assertDatabaseHas('login_attempts', [
            'user_id' => $user->id,
            'email' => $user->email,
            'status' => 'success',
        ]);
    }

    public function test_invalid_credentials_and_inactive_accounts_are_denied_and_logged(): void
    {
        $user = User::factory()->create([
            'status' => 'inactive',
            'email_verified_at' => now(),
            'password' => Hash::make('ValidPassword123'),
        ]);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'WrongPassword123',
        ])->assertUnauthorized();

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'ValidPassword123',
        ])->assertForbidden();

        $this->assertSame(2, LoginAttempt::where('email', $user->email)
            ->where('status', 'failed')
            ->count());
    }

    public function test_login_and_registration_are_rate_limited(): void
    {
        Cache::flush();

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/login', [
                'email' => 'unknown@example.test',
                'password' => 'WrongPassword123',
            ])->assertUnauthorized();
        }

        $this->postJson('/api/login', [
            'email' => 'unknown@example.test',
            'password' => 'WrongPassword123',
        ])->assertTooManyRequests();

        Cache::flush();

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/register', [
                'name' => 'Test Customer',
                'email' => "test-customer-{$attempt}@example.test",
                'password' => 'StrongPassword123',
                'password_confirmation' => 'StrongPassword123',
            ])->assertCreated();
        }

        $this->postJson('/api/register', [
            'name' => 'Rate Limited Customer',
            'email' => 'rate-limited@example.test',
            'password' => 'StrongPassword123',
            'password_confirmation' => 'StrongPassword123',
        ])->assertTooManyRequests();
    }

    public function test_verification_code_resends_are_rate_limited(): void
    {
        Cache::flush();
        $user = User::factory()->unverified()->create(['status' => 'active']);
        $this->actingAs($user->fresh(), 'sanctum');

        for ($attempt = 0; $attempt < 3; $attempt++) {
            $this->postJson('/api/email/send-verification')->assertOk();
        }

        $this->postJson('/api/email/send-verification')->assertTooManyRequests();
    }

    public function test_email_verification_rejects_static_code_and_accepts_expiring_code(): void
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/email/verify', ['code' => '123456'])
            ->assertUnprocessable();
        $this->assertNull($user->fresh()->email_verified_at);

        $this->postJson('/api/email/send-verification')
            ->assertOk()
            ->assertJsonMissingPath('code');

        $code = Cache::get("email_verification_code_{$user->id}");
        $this->postJson('/api/email/verify', ['code' => $code])->assertOk();
        $this->assertNotNull($user->fresh()->email_verified_at);
    }

    public function test_password_reset_link_and_token_reset_work(): void
    {
        Notification::fake();
        $user = User::factory()->create(['password' => Hash::make('OldPassword123')]);
        $user->createToken('existing-session');

        $this->postJson('/api/forgot-password', ['email' => $user->email])
            ->assertOk()
            ->assertJsonPath('status', 'success');

        Notification::assertSentTo($user, ResetPassword::class);
        $resetNotification = Notification::sent($user, ResetPassword::class)->first();
        $this->get(route('password.reset', [
            'token' => $resetNotification->token,
            'email' => $user->email,
        ]))->assertOk();

        $this->postJson('/api/reset-password', [
            'email' => $user->email,
            'token' => $resetNotification->token,
            'password' => 'NewPassword123',
            'password_confirmation' => 'NewPassword123',
        ])->assertOk()
            ->assertJsonPath('status', 'success');

        $user->refresh();
        $this->assertTrue(Hash::check('NewPassword123', $user->password));
        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_password_reset_request_does_not_disclose_unknown_emails(): void
    {
        Notification::fake();

        $response = $this->postJson('/api/forgot-password', ['email' => 'unknown@example.test']);

        $response->assertOk()->assertJsonPath(
            'message',
            'If an account exists for that email, password reset instructions have been sent.'
        );
        Notification::assertNothingSent();
    }
}
