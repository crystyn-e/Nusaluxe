<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\ParentOrder;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SellerCenterTest extends TestCase
{
    use RefreshDatabase;

    public function test_shop_owner_can_open_the_seller_center_and_see_recorded_earnings(): void
    {
        $shop = $this->createShop();
        $product = $this->createProduct($shop);
        $buyer = User::factory()->create(['role' => 'buyer']);
        $parentOrder = ParentOrder::create([
            'user_id' => $buyer->id,
            'invoice_number' => 'INV-SELLER-001',
            'grand_total' => 20000,
            'payment_status' => 'paid',
            'shipping_address' => 'Jalan Merdeka, Bandung',
        ]);
        Order::create([
            'order_code' => 'ORD-SELLER-001',
            'order_number' => 'SELLER-001',
            'parent_order_id' => $parentOrder->id,
            'user_id' => $buyer->id,
            'shop_id' => $shop->id,
            'product_id' => $product->id,
            'quantity' => 1,
            'subtotal' => 20000,
            'shipping_cost' => 0,
            'total_amount' => 20000,
            'platform_fee' => 1000,
            'seller_net_amount' => 19000,
            'status' => 'completed',
        ]);

        $this->actingAs($shop->user)
            ->get(route('seller.center', ['section' => 'earnings']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Seller/Center')
                ->where('shop.id', $shop->id)
                ->where('section', 'earnings')
                ->where('stats.gross_sales', 20000)
                ->where('stats.platform_commission', 1000)
                ->where('stats.net_revenue', 19000)
                ->has('earningsOrders.data', 1)
            );
    }

    public function test_user_without_a_shop_cannot_access_the_seller_center(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($buyer)
            ->get(route('seller.center'))
            ->assertNotFound();
    }

    public function test_seller_cannot_edit_another_shops_product(): void
    {
        $sellerShop = $this->createShop();
        $otherShop = $this->createShop();
        $product = $this->createProduct($otherShop);

        $this->actingAs($sellerShop->user)
            ->patch(route('seller.products.update', $product), [
                'name' => 'Tidak boleh diubah',
                'category' => 'Gaun & Kebaya',
                'material' => 'Sutra',
                'price' => 120000,
                'stock' => 5,
                'description' => 'Perubahan tidak diizinkan.',
                'is_active' => true,
            ])
            ->assertNotFound();

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'name' => 'Kebaya Seller',
        ]);
    }

    public function test_seller_can_edit_and_archive_owned_products_without_deleting_history(): void
    {
        $shop = $this->createShop();
        $product = $this->createProduct($shop);

        $this->actingAs($shop->user)
            ->patch(route('seller.products.update', $product), [
                'name' => 'Kebaya Diperbarui',
                'category' => 'Gaun & Kebaya',
                'material' => 'Sutra premium',
                'price' => 25000,
                'stock' => 4,
                'weight' => 1200,
                'description' => 'Deskripsi baru.',
                'is_active' => true,
            ])
            ->assertRedirect(route('seller.center', ['section' => 'products']));

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'name' => 'Kebaya Diperbarui',
            'material' => 'Sutra premium',
            'weight' => 1200,
        ]);
        $this->assertDatabaseHas('product_variants', [
            'product_id' => $product->id,
            'price' => '25000.00',
            'stock' => 4,
        ]);

        $this->actingAs($shop->user)
            ->patch(route('seller.products.archive', $product))
            ->assertRedirect(route('seller.center', ['section' => 'products']));

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'is_active' => false,
        ]);
    }

    public function test_approved_seller_can_create_product_with_multiple_photos_and_size_measurements(): void
    {
        Storage::fake('public');
        $shop = $this->createShop();

        $this->actingAs($shop->user)
            ->from(route('seller.center', ['section' => 'create']))
            ->post(route('seller.products.store'), [
                'name' => 'Busana Empat Sudut',
                'category' => 'Gaun & Kebaya',
                'material' => 'Sutra',
                'price' => 125000,
                'stock' => 6,
                'weight' => 700,
                'size_chart' => [
                    ['size' => 'M', 'chest_cm' => 92, 'waist_cm' => 74, 'length_cm' => 72],
                ],
                'is_custom_tailor' => false,
                'estimated_days' => 5,
                'description' => 'Busana tenun sutra.',
                'image_front' => UploadedFile::fake()->image('front.jpg'),
                'image_back' => UploadedFile::fake()->image('back.jpg'),
            ])
            ->assertRedirect(route('seller.center', ['section' => 'create']));

        $product = Product::where('name', 'Busana Empat Sudut')->firstOrFail();
        $this->assertSame(700, $product->weight);
        $this->assertCount(2, $product->images);
        $this->assertTrue(Storage::disk('public')->exists($product->images['front']));
        $this->assertTrue(Storage::disk('public')->exists($product->images['back']));
        $this->assertSame(Storage::disk('public')->url($product->images['front']), $product->gallery['front']);
        $this->assertSame($product->gallery, $product->toArray()['gallery']);
        $this->assertDatabaseHas('product_variants', [
            'product_id' => $product->id,
            'size_label' => 'M',
            'chest_cm' => '92.0',
            'waist_cm' => '74.0',
            'length_cm' => '72.0',
            'price' => '125000.00',
            'stock' => 6,
        ]);
    }

    public function test_product_owner_cannot_manage_catalog_before_shop_approval(): void
    {
        $shop = $this->createShop(approved: false);

        $this->actingAs($shop->user)
            ->post(route('seller.products.store'), [])
            ->assertForbidden();
    }

    public function test_legacy_product_image_lists_are_used_as_the_catalog_gallery(): void
    {
        $shop = $this->createShop();
        $product = $this->createProduct($shop);
        $product->update([
            'image_path' => null,
            'images' => [
                'https://images.example.test/front.jpg',
                'https://images.example.test/back.jpg',
            ],
        ]);

        $this->actingAs(User::factory()->create(['role' => 'buyer']))
            ->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('products.0.image_url', 'https://images.example.test/front.jpg')
                ->where('products.0.gallery.front', 'https://images.example.test/front.jpg')
                ->where('products.0.gallery.back', 'https://images.example.test/back.jpg')
            );
    }

    private function createShop(bool $approved = true): Shop
    {
        $owner = User::factory()->create(['role' => 'seller']);

        return Shop::create([
            'user_id' => $owner->id,
            'name' => 'Atelier Seller '.$owner->id,
            'slug' => 'atelier-seller-'.$owner->id,
            'specialty' => 'designer',
            'city_name' => 'Yogyakarta',
            'status' => $approved ? 'approved' : 'pending',
            'is_verified' => $approved,
        ]);
    }

    private function createProduct(Shop $shop): Product
    {
        $category = Category::create([
            'name' => 'Gaun & Kebaya',
            'slug' => 'gaun-kebaya-'.$shop->id,
        ]);
        $product = Product::create([
            'shop_id' => $shop->id,
            'category_id' => $category->id,
            'name' => 'Kebaya Seller',
            'slug' => 'kebaya-seller-'.$shop->id,
            'category' => 'Gaun & Kebaya',
            'material' => 'Sutra',
            'description' => 'Deskripsi kebaya.',
            'is_custom_tailor' => false,
            'estimated_days' => 3,
        ]);
        ProductVariant::create([
            'product_id' => $product->id,
            'size_label' => 'M',
            'price' => 20000,
            'stock' => 8,
        ]);

        return $product;
    }
}
