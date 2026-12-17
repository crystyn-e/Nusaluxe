<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminRoleAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_dashboard_hides_revenue_orders_and_staff_management(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->get(route('admin.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Index')
                ->where('isSuperAdmin', false)
                ->where('stats.realized_commission', null)
                ->where('stats.pending_commission', null)
                ->where('stats.total_gmv', null)
                ->has('orders', 0)
                ->has('merchantLedger', 0)
                ->has('adminStaff', 0)
            );
    }

    public function test_admin_can_edit_and_deactivate_regular_users_without_hard_deleting_them(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $buyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($admin)
            ->patch(route('admin.users.update', $buyer), [
                'name' => 'Pembeli Baru',
                'email' => 'pembeli-baru@example.test',
                'phone' => '08123456789',
            ])
            ->assertSessionHasNoErrors();

        $buyer->refresh();
        $this->assertSame('Pembeli Baru', $buyer->name);
        $this->assertSame('pembeli-baru@example.test', $buyer->email);

        $this->actingAs($admin)
            ->delete(route('admin.users.destroy', $buyer))
            ->assertSessionHasNoErrors();

        $this->assertSoftDeleted('users', ['id' => $buyer->id]);
    }

    public function test_admin_can_edit_shop_and_product_catalog_details(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $owner = User::factory()->create(['role' => 'seller']);
        $shop = Shop::create([
            'user_id' => $owner->id,
            'name' => 'Butik Lama',
            'slug' => 'butik-lama',
            'specialty' => 'designer',
            'city_name' => 'Solo',
            'status' => 'pending',
            'is_verified' => false,
        ]);
        $category = Category::create([
            'name' => 'Gaun',
            'slug' => 'gaun',
        ]);
        $product = Product::create([
            'shop_id' => $shop->id,
            'category_id' => $category->id,
            'name' => 'Produk Lama',
            'slug' => 'produk-lama',
            'category' => 'Gaun',
            'material' => 'Sutra',
            'description' => 'Deskripsi awal produk.',
        ]);
        ProductVariant::create([
            'product_id' => $product->id,
            'size_label' => 'M',
            'price' => 100000,
            'stock' => 3,
        ]);

        $this->actingAs($admin)
            ->patch(route('admin.shops.update', $shop), [
                'name' => 'Butik Diperbarui',
                'specialty' => 'designer',
                'city_name' => 'Bandung',
                'description' => 'Deskripsi butik baru.',
                'portfolio_url' => null,
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('shops', [
            'id' => $shop->id,
            'name' => 'Butik Diperbarui',
            'city_name' => 'Bandung',
        ]);

        $this->actingAs($admin)
            ->patch(route('admin.products.update', $product), [
                'name' => 'Produk Diperbarui',
                'category' => 'Gaun',
                'material' => 'Sutra premium',
                'description' => 'Deskripsi produk baru.',
                'price' => 125000,
                'is_active' => true,
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'name' => 'Produk Diperbarui',
            'material' => 'Sutra premium',
        ]);
        $this->assertDatabaseHas('product_variants', [
            'product_id' => $product->id,
            'price' => '125000.00',
        ]);
    }

    public function test_deactivating_a_seller_also_closes_their_shop_and_products(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $seller = User::factory()->create(['role' => 'seller']);
        $shop = Shop::create([
            'user_id' => $seller->id,
            'name' => 'Butik Seller',
            'slug' => 'butik-seller',
            'specialty' => 'designer',
            'city_name' => 'Solo',
            'status' => 'approved',
            'is_verified' => true,
        ]);
        $category = Category::create([
            'name' => 'Kebaya',
            'slug' => 'kebaya',
        ]);
        $product = Product::create([
            'shop_id' => $shop->id,
            'category_id' => $category->id,
            'name' => 'Kebaya Seller',
            'slug' => 'kebaya-seller',
            'category' => 'Kebaya',
            'material' => 'Sutra',
            'description' => 'Produk seller.',
            'is_active' => true,
        ]);

        $this->actingAs($admin)
            ->delete(route('admin.users.destroy', $seller))
            ->assertSessionHasNoErrors();

        $this->assertSoftDeleted('users', ['id' => $seller->id]);
        $this->assertDatabaseHas('shops', [
            'id' => $shop->id,
            'status' => 'rejected',
            'is_verified' => false,
        ]);
        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'is_active' => false,
        ]);
    }

    public function test_admin_cannot_manage_admin_accounts_or_owner_policies(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $otherAdmin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->patch(route('admin.users.update', $otherAdmin), [
                'name' => 'Unauthorized',
                'email' => 'changed@example.test',
            ])
            ->assertForbidden();

        $this->actingAs($admin)
            ->post(route('admin.staff.store'), [
                'name' => 'Another Admin',
                'email' => 'another-admin@example.test',
                'password' => 'password123',
            ])
            ->assertForbidden();

        $this->actingAs($admin)
            ->patch(route('admin.settings.update'), [
                'commission_rate_percent' => 7,
                'platform_bank_info' => 'Pelunasan komisi Nusaluxe',
            ])
            ->assertForbidden();
    }

    public function test_super_admin_can_create_staff_accounts(): void
    {
        $superAdmin = User::factory()->create(['role' => 'super_admin']);

        $this->actingAs($superAdmin)
            ->post(route('admin.staff.store'), [
                'name' => 'Staf Operasional',
                'email' => 'staf@example.test',
                'password' => 'password123',
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('users', [
            'name' => 'Staf Operasional',
            'email' => 'staf@example.test',
            'role' => 'admin',
        ]);
    }
}
