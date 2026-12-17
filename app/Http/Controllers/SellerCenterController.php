<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use App\Models\Shop;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SellerCenterController extends Controller
{
    private const SECTIONS = ['overview', 'products', 'create', 'orders', 'earnings'];

    public function index(Request $request, ?string $section = 'overview'): Response
    {
        abort_unless(in_array($section, self::SECTIONS, true), 404);

        $orderStatus = (string) $request->query('status', 'all');
        abort_unless(in_array($orderStatus, [
            'all',
            'pending_payment',
            'processing',
            'shipped',
            'delivered',
            'completed',
            'cancelled',
            'disputed',
        ], true), 404);

        $shop = Shop::where('user_id', $request->user()->id)->firstOrFail();
        $orders = $shop->orders();
        $completedOrders = (clone $orders)->where('status', 'completed');
        $statusCounts = (clone $orders)
            ->select('status', DB::raw('COUNT(*) as total'))
            ->groupBy('status')
            ->pluck('total', 'status');

        $products = in_array($section, ['products', 'overview'], true)
            ? $shop->products()->with('variants')->latest()->get()
            : collect();

        $sellerOrders = $section === 'orders'
            ? (clone $orders)
                ->with(['product:id,name,image_path', 'buyer:id,name,phone'])
                ->when($orderStatus !== 'all', fn ($query) => $query->where('status', $orderStatus))
                ->latest()
                ->paginate(15)
                ->withQueryString()
            : collect();

        $earningsOrders = $section === 'earnings'
            ? (clone $completedOrders)
                ->with(['product:id,name,image_path', 'buyer:id,name'])
                ->latest()
                ->paginate(15)
                ->withQueryString()
            : collect();

        return Inertia::render('Seller/Center', [
            'section' => $section,
            'shop' => $shop,
            'products' => $products,
            'orders' => $sellerOrders,
            'earningsOrders' => $earningsOrders,
            'categories' => $section === 'create'
                ? Category::query()->orderBy('name')->get(['id', 'name'])
                : [],
            'stats' => [
                'products_count' => $shop->products()->count(),
                'active_products_count' => $shop->products()->where('is_active', true)->count(),
                'orders_count' => (clone $orders)->count(),
                'awaiting_orders_count' => $statusCounts->get('pending_payment', 0),
                'processing_orders_count' => $statusCounts->get('processing', 0),
                'shipped_orders_count' => $statusCounts->get('shipped', 0),
                'completed_orders_count' => $statusCounts->get('completed', 0),
                'cancelled_orders_count' => $statusCounts->get('cancelled', 0),
                'gross_sales' => (clone $completedOrders)->sum('subtotal'),
                'platform_commission' => (clone $completedOrders)->sum('platform_fee'),
                'net_revenue' => (clone $completedOrders)->sum('seller_net_amount'),
            ],
            'orderStatus' => $orderStatus,
        ]);
    }

    public function updateProduct(Request $request, Product $product): RedirectResponse
    {
        $shop = Shop::where('user_id', $request->user()->id)->firstOrFail();
        $ownedProduct = $shop->products()->whereKey($product->id)->firstOrFail();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'string', 'max:60'],
            'material' => ['required', 'string', 'max:120'],
            'price' => ['required', 'numeric', 'min:10000'],
            'stock' => ['required', 'integer', 'min:0', 'max:100000'],
            'weight' => ['required', 'integer', 'min:1', 'max:30000'],
            'description' => ['required', 'string', 'max:1000'],
            'is_active' => ['required', 'boolean'],
        ]);

        DB::transaction(function () use ($ownedProduct, $validated): void {
            $category = Category::firstOrCreate(
                ['slug' => Str::slug($validated['category'])],
                ['name' => $validated['category']],
            );

            $ownedProduct->update([
                'category_id' => $category->id,
                'name' => $validated['name'],
                'category' => $validated['category'],
                'material' => $validated['material'],
                'weight' => $validated['weight'],
                'description' => $validated['description'],
                'is_active' => $validated['is_active'],
            ]);

            $ownedProduct->variants()->update([
                'price' => $validated['price'],
                'stock' => $validated['stock'],
            ]);
        });

        return redirect()->route('seller.center', ['section' => 'products'])
            ->with('success', 'Informasi produk berhasil diperbarui.');
    }

    public function archiveProduct(Request $request, Product $product): RedirectResponse
    {
        $shop = Shop::where('user_id', $request->user()->id)->firstOrFail();
        $ownedProduct = $shop->products()->whereKey($product->id)->firstOrFail();

        $ownedProduct->update(['is_active' => false]);

        return redirect()->route('seller.center', ['section' => 'products'])
            ->with('success', 'Produk diarsipkan dan tidak lagi ditampilkan di katalog.');
    }
}
