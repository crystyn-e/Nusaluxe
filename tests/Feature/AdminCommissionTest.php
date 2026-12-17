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
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminCommissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_super_admin_sees_completed_commission_due_separately_from_collected_commission(): void
    {
        $admin = User::factory()->create(['role' => 'super_admin']);
        $order = $this->createCompletedOrder('unpaid');
        $this->createCompletedOrder('paid', $order->shop);

        $this->actingAs($admin)
            ->get(route('admin.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Index')
                ->where('stats.pending_commission', 1000)
                ->where('stats.realized_commission', 1000)
                ->where('stats.commission_due_orders_count', 1)
            );
    }

    public function test_super_admin_can_record_commission_paid_outside_platform_and_only_once(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $superAdmin = User::factory()->create(['role' => 'super_admin']);
        $buyer = User::factory()->create(['role' => 'buyer']);
        $order = $this->createCompletedOrder('unpaid', null, $buyer);

        $this->actingAs($buyer)
            ->patch(route('admin.orders.commission_paid', $order))
            ->assertForbidden();

        $this->actingAs($admin)
            ->patch(route('admin.orders.commission_paid', $order))
            ->assertForbidden();

        $this->actingAs($superAdmin)
            ->from(route('admin.index'))
            ->patch(route('admin.orders.commission_paid', $order))
            ->assertRedirect(route('admin.index'));

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'platform_commission_status' => 'paid',
        ]);
        $this->assertNotNull($order->fresh()->platform_commission_paid_at);
        $this->assertDatabaseHas('admin_audit_logs', [
            'user_id' => $superAdmin->id,
            'action' => 'MARK_COMMISSION_PAID',
            'target' => $order->order_code,
        ]);

        $this->actingAs($superAdmin)
            ->patch(route('admin.orders.commission_paid', $order))
            ->assertStatus(422);
    }

    public function test_admin_cannot_mark_commission_paid_before_an_order_is_completed(): void
    {
        $admin = User::factory()->create(['role' => 'super_admin']);
        $order = $this->createCompletedOrder('not_due');
        $order->update(['status' => 'processing']);

        $this->actingAs($admin)
            ->patch(route('admin.orders.commission_paid', $order))
            ->assertStatus(422);

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'platform_commission_status' => 'not_due',
        ]);
    }

    private function createCompletedOrder(
        string $commissionStatus,
        ?Shop $shop = null,
        ?User $buyer = null,
    ): Order {
        $shopNumber = Shop::count() + 1;
        $productNumber = Product::count() + 1;
        $orderNumber = Order::count() + 1;
        $parentOrderNumber = ParentOrder::count() + 1;

        $shop ??= Shop::create([
            'user_id' => User::factory()->create(['role' => 'seller'])->id,
            'name' => 'Tenun Senja Atelier',
            'slug' => 'tenun-senja-'.$shopNumber,
            'specialty' => 'designer',
            'city_name' => 'Yogyakarta',
            'status' => 'approved',
            'is_verified' => true,
        ]);
        $buyer ??= User::factory()->create(['role' => 'buyer']);
        $category = Category::create([
            'name' => 'Busana '.$productNumber,
            'slug' => 'busana-'.$productNumber,
        ]);
        $product = Product::create([
            'shop_id' => $shop->id,
            'category_id' => $category->id,
            'name' => 'Kebaya Tenun '.$productNumber,
            'slug' => 'kebaya-'.$productNumber,
            'category' => $category->name,
            'material' => 'Tenun ikat',
            'description' => 'Kebaya kontemporer.',
            'is_custom_tailor' => false,
            'estimated_days' => 2,
        ]);
        ProductVariant::create([
            'product_id' => $product->id,
            'size_label' => 'M',
            'price' => 20000,
            'stock' => 5,
        ]);
        $parentOrder = ParentOrder::create([
            'user_id' => $buyer->id,
            'invoice_number' => 'NSL-PARENT-'.$parentOrderNumber,
            'grand_total' => 45000,
            'payment_status' => 'paid',
            'shipping_address' => 'Jalan Merdeka 10, Bandung',
        ]);

        return Order::create([
            'order_code' => 'NSL-'.$orderNumber,
            'order_number' => 'NSL-NUM-'.$orderNumber,
            'parent_order_id' => $parentOrder->id,
            'user_id' => $buyer->id,
            'shop_id' => $shop->id,
            'product_id' => $product->id,
            'quantity' => 1,
            'subtotal' => 20000,
            'total_amount' => 45000,
            'shipping_cost' => 25000,
            'platform_fee' => 1000,
            'seller_net_amount' => 19000,
            'platform_commission_status' => $commissionStatus,
            'payment_method' => 'Transfer langsung ke butik',
            'shipping_address' => 'Jalan Merdeka 10, Bandung',
            'status' => 'completed',
        ]);
    }
}
