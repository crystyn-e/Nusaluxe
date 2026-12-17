<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use App\Models\Shop;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $role = $user->role ?? 'buyer';

        // Data khusus Pembeli
        $buyerData = [
            'measurementsCount' => Schema::hasTable('body_measurements')
                ? $user->bodyMeasurements()->count()
                : 0,
            'activeOrdersCount' => Schema::hasTable('orders')
                ? Order::where('user_id', $user->id)
                    ->whereIn('status', ['pending', 'paid', 'tailoring', 'shipped'])
                    ->count()
                : 0,
            'recentOrders' => Schema::hasTable('orders')
                ? Order::where('user_id', $user->id)->latest()->take(5)->get()
                : [],
        ];

        // Data khusus Mitra Atelier (Penjual)
        $shop = Schema::hasTable('shops')
            ? Shop::where('user_id', $user->id)->first()
            : null;

        $sellerData = [
            'shop' => $shop,
            'productsCount' => ($shop && Schema::hasTable('products'))
                ? Product::where('shop_id', $shop->id)->count()
                : 0,
            'pendingOrdersCount' => ($shop && Schema::hasTable('orders'))
                ? Order::where('shop_id', $shop->id)
                    ->whereIn('status', ['paid', 'tailoring'])
                    ->count()
                : 0,
            'totalRevenue' => ($shop && Schema::hasTable('orders'))
                ? (int) Order::where('shop_id', $shop->id)
                    ->where('status', 'completed')
                    ->sum('total_amount')
                : 0,
        ];

        // Data khusus Admin Kurator
        $adminData = null;
        if (in_array($role, ['admin', 'super_admin'], true)) {
            $adminData = [
                'pendingShops' => Schema::hasTable('shops')
                    ? Shop::with('user:id,name,email,phone')
                        ->where('is_verified', false)
                        ->latest()
                        ->get()
                    : [],
                'verifiedShopsCount' => Schema::hasTable('shops')
                    ? Shop::where('is_verified', true)->count()
                    : 0,
                'totalProductsCount' => Schema::hasTable('products')
                    ? Product::count()
                    : 0,
            ];
        }

        return Inertia::render('Dashboard', [
            'buyerData' => $buyerData,
            'sellerData' => $sellerData,
            'adminData' => $adminData,
        ]);
    }

    /**
     * Persetujuan verifikasi Atelier oleh Admin Kurator
     */
    public function verifyShop(Request $request, Shop $shop): RedirectResponse
    {
        if ($request->user()->role !== 'admin') {
            abort(403, 'Akses khusus Admin Kurator Nusaluxe.');
        }

        $shop->update([
            'is_verified' => true,
            'status' => 'approved',
            'description' => str_contains((string) $shop->description, 'menunggu proses kurasi')
                ? 'Atelier resmi terkurasi di Nusaluxe.'
                : $shop->description,
        ]);

        return back()->with('success', "Atelier {$shop->name} berhasil diverifikasi dan etalase kini aktif.");
    }
}
