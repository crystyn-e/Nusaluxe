<?php

namespace Tests\Feature;

use App\Models\Cart;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class CheckoutCommissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_destination_search_returns_a_normalized_indonesian_address(): void
    {
        config(['services.rajaongkir.api_key' => 'test-key']);
        Http::fake([
            '*destination/domestic-destination*' => Http::response([
                'data' => [[
                    'id' => 123456,
                    'province_name' => 'Sumatera Utara',
                    'city_name' => 'Kota Medan',
                    'district_name' => 'Medan Baru',
                    'subdistrict_name' => 'Babura',
                    'zip_code' => '20153',
                ]],
            ]),
        ]);

        $buyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($buyer)
            ->getJson(route('shipping.destinations', ['search' => 'Babura']))
            ->assertOk()
            ->assertJsonPath('data.0.id', '123456')
            ->assertJsonPath('data.0.province', 'Sumatera Utara')
            ->assertJsonPath('data.0.regency', 'Kota Medan')
            ->assertJsonPath('data.0.district', 'Medan Baru')
            ->assertJsonPath('data.0.village', 'Babura')
            ->assertJsonPath('data.0.postal_code', '20153');
    }

    public function test_destination_search_explains_when_the_shipping_api_key_is_missing(): void
    {
        config(['services.rajaongkir.api_key' => null]);
        $buyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($buyer)
            ->getJson(route('shipping.destinations', ['search' => 'Babura']))
            ->assertStatus(503)
            ->assertJsonPath('message', 'Tambahkan RAJAONGKIR_API_KEY ke file .env untuk mencari alamat.');
    }

    public function test_checkout_records_five_percent_commission_per_unit_without_holding_customer_funds(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);
        $shop = $this->createApprovedShop();
        $product = $this->createProduct($shop, 10005);
        $cart = Cart::create([
            'user_id' => $buyer->id,
            'product_id' => $product->id,
            'order_type' => 'ready',
            'standard_size' => 'M',
            'quantity' => 3,
        ]);

        $quoteToken = $this->createShippingQuote($buyer, $cart, 25000);
        $response = $this->actingAs($buyer)
            ->post(route('checkout.store'), $this->checkoutData($cart, $quoteToken));

        $response->assertRedirect(route('akun.index'));
        $order = Order::query()->sole();

        $this->assertSame(30015.0, $order->productSubtotal());
        $this->assertSame(55015.0, $order->grossTotal());
        $this->assertSame(1500.0, $order->platformFeeAmount());
        $this->assertSame(28515.0, $order->sellerNetAmount());
        $this->assertSame('pending_payment', $order->status);
        $this->assertSame('not_due', $order->platform_commission_status);

        $this->assertDatabaseHas('parent_orders', [
            'id' => $order->parent_order_id,
            'grand_total' => '55015.00',
            'payment_status' => 'unpaid',
        ]);
        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'subtotal' => '30015.00',
            'shipping_cost' => 25000,
            'platform_fee' => '1500.00',
            'seller_net_amount' => '28515.00',
            'payment_method' => 'Transfer langsung ke butik',
        ]);
        $this->assertDatabaseMissing('withdrawals', [
            'shop_id' => $shop->id,
        ]);
    }

    public function test_buyer_and_boutique_settle_payment_directly_before_commission_becomes_due(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);
        $shop = $this->createApprovedShop();
        $product = $this->createProduct($shop, 20000);
        $cart = Cart::create([
            'user_id' => $buyer->id,
            'product_id' => $product->id,
            'order_type' => 'ready',
            'standard_size' => 'M',
            'quantity' => 1,
        ]);

        $quoteToken = $this->createShippingQuote($buyer, $cart, 25000);
        $this->actingAs($buyer)
            ->post(route('checkout.store'), $this->checkoutData($cart, $quoteToken))
            ->assertRedirect(route('akun.index'));

        $order = Order::query()->sole();

        $this->actingAs($shop->user)->patch(route('seller.orders.status', $order), [
            'status' => 'processing',
        ])->assertSessionHasNoErrors();

        $this->assertDatabaseHas('parent_orders', [
            'id' => $order->parent_order_id,
            'payment_status' => 'paid',
        ]);

        $this->actingAs($shop->user)->patch(route('seller.orders.status', $order), [
            'status' => 'shipped',
        ])->assertSessionHasNoErrors();

        $this->actingAs($shop->user)->patch(route('seller.orders.status', $order), [
            'status' => 'delivered',
        ])->assertSessionHasNoErrors();

        $this->actingAs($buyer)
            ->patch(route('orders.complete', $order))
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => 'completed',
            'platform_fee' => '1000.00',
            'platform_commission_status' => 'unpaid',
        ]);
    }

    public function test_buyer_cannot_checkout_from_a_boutique_that_is_not_approved(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);
        $seller = User::factory()->create(['role' => 'seller']);
        $pendingShop = Shop::create([
            'user_id' => $seller->id,
            'name' => 'Butik Menunggu',
            'slug' => 'butik-menunggu',
            'specialty' => 'designer',
            'city_name' => 'Solo',
            'status' => 'pending',
            'is_verified' => false,
        ]);
        $product = $this->createProduct($pendingShop, 20000);
        $cart = Cart::create([
            'user_id' => $buyer->id,
            'product_id' => $product->id,
            'order_type' => 'ready',
            'standard_size' => 'M',
            'quantity' => 1,
        ]);

        $quoteToken = Crypt::encryptString(json_encode([
            'user_id' => $buyer->id,
            'cart_ids' => [$cart->id],
            'destination_id' => '123456',
            'courier_code' => 'jne',
            'courier_name' => 'JNE · REG',
            'shop_shipping' => [(string) $pendingShop->id => 25000],
            'cart_signature' => [
                (string) $cart->id => [
                    'product_id' => $product->id,
                    'quantity' => $cart->quantity,
                    'shop_id' => $pendingShop->id,
                    'weight' => $product->weight,
                ],
            ],
        ], JSON_THROW_ON_ERROR));

        $response = $this->actingAs($buyer)
            ->from(route('home'))
            ->post(route('checkout.store'), $this->checkoutData($cart, $quoteToken));

        $response->assertRedirect(route('home'));
        $response->assertSessionHasErrors('cart_ids');
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('parent_orders', 0);
    }

    private function createApprovedShop(): Shop
    {
        $seller = User::factory()->create(['role' => 'seller']);

        return Shop::create([
            'user_id' => $seller->id,
            'name' => 'Tenun Senja Atelier',
            'slug' => 'tenun-senja-'.$seller->id,
            'specialty' => 'designer',
            'city_id' => '501',
            'city_name' => 'Yogyakarta',
            'status' => 'approved',
            'is_verified' => true,
        ]);
    }

    private function createProduct(Shop $shop, int $price): Product
    {
        $category = Category::create([
            'name' => 'Busana Nusantara',
            'slug' => 'busana-nusantara-'.$shop->id,
        ]);

        $product = Product::create([
            'shop_id' => $shop->id,
            'category_id' => $category->id,
            'name' => 'Kebaya Tenun',
            'slug' => 'kebaya-tenun-'.$shop->id,
            'category' => $category->name,
            'material' => 'Tenun ikat dan sutra',
            'description' => 'Busana kontemporer dengan tenun Nusantara.',
            'is_custom_tailor' => false,
            'estimated_days' => 2,
        ]);

        ProductVariant::create([
            'product_id' => $product->id,
            'size_label' => 'M',
            'price' => $price,
            'stock' => 10,
        ]);

        return $product;
    }

    private function createShippingQuote(User $buyer, Cart $cart, int $cost): string
    {
        config(['services.rajaongkir.api_key' => 'test-key']);
        Http::fake([
            '*calculate/domestic-cost*' => Http::response([
                'data' => [
                    ['service' => 'REG', 'cost' => $cost],
                ],
            ]),
        ]);

        $response = $this->actingAs($buyer)->postJson(route('shipping.rates'), [
            'cart_ids' => [$cart->id],
            'destination_id' => '123456',
        ]);
        $response->assertOk();

        return $response->json('data.0.quote_token');
    }

    /**
     * @return array<string, mixed>
     */
    private function checkoutData(Cart $cart, string $quoteToken): array
    {
        return [
            'cart_ids' => [$cart->id],
            'quote_token' => $quoteToken,
            'address' => [
                'recipient_name' => 'Pembeli Test',
                'phone' => '081234567890',
                'street_address' => 'Jalan Merdeka 10',
                'destination_id' => '123456',
                'province' => 'Jawa Barat',
                'regency' => 'Kota Bandung',
                'district' => 'Coblong',
                'village' => 'Dago',
                'postal_code' => '40135',
            ],
        ];
    }
}
