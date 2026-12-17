<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_can_be_rendered(): void
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_new_users_can_register(): void
    {
        $response = $this->post('/register', [
            'role' => 'buyer',
            'name' => 'Test User',
            'email' => 'test@example.com',
            'phone' => '081234567890',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));
    }

    public function test_guest_can_register_as_a_seller_and_create_a_pending_shop(): void
    {
        $response = $this->post('/register', [
            'role' => 'seller',
            'name' => 'Designer Nusaluxe',
            'email' => 'designer@example.com',
            'phone' => '081234567890',
            'password' => 'password',
            'password_confirmation' => 'password',
            'shop_name' => 'Atelier Nusantara',
            'city_name' => 'Bandung',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));
        $this->assertDatabaseHas('users', [
            'email' => 'designer@example.com',
            'role' => 'seller',
        ]);
        $this->assertDatabaseHas('shops', [
            'name' => 'Atelier Nusantara',
            'city_name' => 'Bandung',
            'status' => 'pending',
            'is_verified' => false,
            'bank_account_number' => null,
        ]);
    }
}
