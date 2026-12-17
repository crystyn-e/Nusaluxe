<?php

namespace Tests\Feature;

use App\Models\Shop;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ShopOpeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_to_login_when_opening_a_shop(): void
    {
        $this->get(route('seller.shops.create'))
            ->assertRedirect(route('login'));
    }

    public function test_buyer_without_a_shop_can_view_the_shop_opening_form(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($buyer)
            ->get(route('seller.shops.create'))
            ->assertOk();
    }

    public function test_buyer_can_open_a_shop_and_enters_the_admin_review_queue(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);

        $response = $this->actingAs($buyer)->post(route('seller.shops.store'), [
            'name' => 'Tenun Senja Atelier',
            'specialty' => 'designer',
            'city_id' => '501',
            'city_name' => 'Yogyakarta',
            'description' => 'Busana kontemporer dengan tenun Nusantara.',
            'portfolio_url' => 'https://example.com/tenun-senja',
        ]);

        $response->assertRedirect(route('home'));
        $response->assertSessionHas('success');
        $this->assertDatabaseHas('users', [
            'id' => $buyer->id,
            'role' => 'seller',
        ]);
        $this->assertDatabaseHas('shops', [
            'user_id' => $buyer->id,
            'name' => 'Tenun Senja Atelier',
            'city_id' => '501',
            'city_name' => 'Yogyakarta',
            'status' => 'pending',
            'is_verified' => false,
            'bank_account_number' => null,
        ]);
    }

    public function test_invalid_shop_details_do_not_change_the_buyer_account(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);

        $response = $this->actingAs($buyer)->from(route('seller.shops.create'))
            ->post(route('seller.shops.store'), []);

        $response->assertRedirect(route('seller.shops.create'));
        $response->assertSessionHasErrors(['name', 'specialty', 'city_id', 'city_name']);
        $this->assertDatabaseMissing('shops', ['user_id' => $buyer->id]);
        $this->assertDatabaseHas('users', [
            'id' => $buyer->id,
            'role' => 'buyer',
        ]);
    }

    public function test_existing_sellers_cannot_open_another_shop(): void
    {
        $seller = User::factory()->create(['role' => 'seller']);

        $this->actingAs($seller)
            ->get(route('seller.shops.create'))
            ->assertForbidden();

        $this->actingAs($seller)
            ->post(route('seller.shops.store'), [
                'name' => 'Another Shop',
                'specialty' => 'designer',
                'city_name' => 'Bandung',
            ])
            ->assertForbidden();

        $this->assertDatabaseMissing('shops', ['name' => 'Another Shop']);
    }

    public function test_buyer_with_an_existing_shop_cannot_open_another_one(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);
        Shop::create([
            'user_id' => $buyer->id,
            'name' => 'Existing Shop',
            'slug' => 'existing-shop-test',
            'specialty' => 'designer',
            'city_name' => 'Jakarta',
            'status' => 'pending',
            'is_verified' => false,
        ]);

        $this->actingAs($buyer)
            ->post(route('seller.shops.store'), [
                'name' => 'Another Shop',
                'specialty' => 'designer',
                'city_name' => 'Bandung',
            ])
            ->assertForbidden();

        $this->assertDatabaseMissing('shops', ['name' => 'Another Shop']);
    }

    public function test_shop_owner_can_complete_the_shipping_origin_profile(): void
    {
        $seller = User::factory()->create(['role' => 'seller']);
        $shop = Shop::create([
            'user_id' => $seller->id,
            'name' => 'Medan Atelier',
            'slug' => 'medan-atelier-test',
            'specialty' => 'designer',
            'city_name' => 'Medan',
            'status' => 'approved',
            'is_verified' => true,
        ]);

        $this->actingAs($seller)
            ->get(route('seller.shops.profile'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Seller/Shop/Profile')
                ->where('shop.id', $shop->id));

        $this->actingAs($seller)
            ->patch(route('seller.shops.profile.update'), [
                'city_id' => '80123',
                'city_name' => 'Medan, Sumatera Utara',
            ])
            ->assertRedirect(route('seller.center'));

        $this->assertDatabaseHas('shops', [
            'id' => $shop->id,
            'city_id' => '80123',
            'city_name' => 'Medan, Sumatera Utara',
        ]);
    }

    public function test_admin_approval_makes_a_new_shop_official(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $owner = User::factory()->create(['role' => 'seller']);
        $shop = Shop::create([
            'user_id' => $owner->id,
            'name' => 'Batik Modern',
            'slug' => 'batik-modern-test',
            'specialty' => 'designer',
            'city_name' => 'Solo',
            'status' => 'pending',
            'is_verified' => false,
        ]);

        $response = $this->actingAs($admin)
            ->from(route('admin.index'))
            ->patch(route('admin.shops.verify', $shop));

        $response->assertRedirect(route('admin.index'));
        $this->assertDatabaseHas('shops', [
            'id' => $shop->id,
            'status' => 'approved',
            'is_verified' => true,
        ]);
        $this->assertDatabaseHas('admin_audit_logs', [
            'user_id' => $admin->id,
            'action' => 'VERIFY_SHOP',
            'target' => 'Batik Modern',
        ]);
    }

    public function test_admin_revocation_returns_a_shop_to_pending_review(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $owner = User::factory()->create(['role' => 'seller']);
        $shop = Shop::create([
            'user_id' => $owner->id,
            'name' => 'Wastra Pesisir',
            'slug' => 'wastra-pesisir-test',
            'specialty' => 'ethnic_artisan',
            'city_name' => 'Pekalongan',
            'status' => 'approved',
            'is_verified' => true,
        ]);

        $response = $this->actingAs($admin)
            ->from(route('admin.index'))
            ->patch(route('admin.shops.revoke', $shop));

        $response->assertRedirect(route('admin.index'));
        $this->assertDatabaseHas('shops', [
            'id' => $shop->id,
            'status' => 'pending',
            'is_verified' => false,
        ]);
    }
}
