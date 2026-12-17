<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\MarketplaceController;
use App\Http\Controllers\ProductDetailController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SellerCenterController;
use App\Http\Controllers\ShippingController;
use App\Http\Controllers\ShopController;
use App\Models\Cart;
use App\Models\Product;
use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Halaman Utama Marketplace (Otomatis arahkan Admin / Super Admin ke /admin)
Route::get('/', function (Request $request) {
    if (Auth::check() && in_array(Auth::user()->role, ['super_admin', 'admin'])) {
        return redirect()->route('admin.index');
    }

    return app(MarketplaceController::class)->index($request);
})->name('home');

// Halaman Katalog Terpisah (Otomatis arahkan Admin / Super Admin ke /admin)
Route::get('/katalog', function () {
    if (Auth::check() && in_array(Auth::user()->role, ['super_admin', 'admin'])) {
        return redirect()->route('admin.index');
    }

    $user = Auth::user();

    return Inertia::render('Katalog', [
        'products' => Product::with(['shop', 'variants'])
            ->where('is_active', true)
            ->whereHas('shop', fn($q) => $q->where('is_verified', true)->where('status', 'approved'))
            ->latest()
            ->get(),
        'carts' => $user ? Cart::with('product.shop')->where('user_id', $user->id)->get() : [],
    ]);
})->name('katalog.index');

Route::get('/produk/{product}', [ProductDetailController::class, 'show'])->name('products.show');

// Webhook Notifikasi Pembayaran dari Server Midtrans (Tanpa CSRF)
Route::post('/midtrans/notification', [MarketplaceController::class, 'midtransNotification'])
    ->withoutMiddleware([VerifyCsrfToken::class])
    ->name('midtrans.notification');

// Portal Login Khusus Administrator & Super Admin (/admin/login)
Route::middleware('guest')->group(function () {
    Route::get('/admin/login', [AdminController::class, 'showLoginForm'])->name('admin.login');
    Route::post('/admin/login', [AdminController::class, 'login'])->name('admin.login.submit');
});

Route::middleware('auth')->group(function () {
    Route::get('/dashboard', function (Request $request) {
        return in_array($request->user()?->role, ['super_admin', 'admin'])
            ? redirect()->route('admin.index')
            : redirect('/');
    })->name('dashboard');

    // =====================================================================
    // SUPER ADMIN & ADMIN COMMAND CENTRE
    // =====================================================================
    Route::prefix('admin')->name('admin.')->group(function () {
        Route::get('/', [AdminController::class, 'index'])->name('index');
        Route::post('/logout', [AdminController::class, 'logout'])->name('logout');

        // Akses operasional untuk Super Admin dan Admin
        Route::patch('/shops/{shop}/verify', [AdminController::class, 'verifyShop'])->name('shops.verify');
        Route::patch('/shops/{shop}/revoke', [AdminController::class, 'revokeShop'])->name('shops.revoke');
        Route::patch('/shops/{shop}', [AdminController::class, 'updateShop'])->name('shops.update');
        Route::patch('/users/{user}', [AdminController::class, 'updateUser'])->name('users.update');
        Route::delete('/users/{user}', [AdminController::class, 'destroyUser'])->name('users.destroy');
        Route::patch('/orders/{order}/force-complete', [AdminController::class, 'forceCompleteOrder'])->name('orders.force_complete');
        Route::patch('/orders/{order}/cancel', [AdminController::class, 'cancelOrder'])->name('orders.cancel');
        Route::patch('/orders/{order}/resolve-refund', [AdminController::class, 'resolveDisputeRefund'])->name('orders.resolve_refund');
        Route::patch('/orders/{order}/resolve-release', [AdminController::class, 'resolveDisputeRelease'])->name('orders.resolve_release');
        Route::patch('/orders/{order}/commission-paid', [AdminController::class, 'markCommissionPaid'])->name('orders.commission_paid');

        Route::patch('/products/{product}', [AdminController::class, 'updateProduct'])->name('products.update');
        Route::delete('/products/{product}', [AdminController::class, 'destroyProduct'])->name('products.destroy');

        // Otoritas Khusus Super Admin (Staff, Audit & Pengaturan Global)
        Route::post('/staff', [AdminController::class, 'storeStaff'])->name('staff.store');
        Route::patch('/staff/{user}', [AdminController::class, 'updateStaff'])->name('staff.update');
        Route::delete('/staff/{user}', [AdminController::class, 'destroyStaff'])->name('staff.destroy');
        Route::patch('/settings', [AdminController::class, 'updateSettings'])->name('settings.update');
    });

    // Rute Pembeli & Penjual
    Route::get('/akun', [MarketplaceController::class, 'profilePage'])->name('akun.index');
    Route::get('/cart', [MarketplaceController::class, 'cartPage'])->name('cart.index');
    Route::get('/checkout', [MarketplaceController::class, 'checkoutPage'])->name('checkout.index');
    Route::get('/shipping/destinations', [ShippingController::class, 'destinations'])->name('shipping.destinations');
    Route::post('/shipping/rates', [ShippingController::class, 'rates'])->name('shipping.rates');
    Route::get('/seller/shop/create', [ShopController::class, 'create'])->name('seller.shops.create');
    Route::post('/seller/shop', [ShopController::class, 'store'])->name('seller.shops.store');
    Route::get('/seller/shop/profile', [ShopController::class, 'edit'])->name('seller.shops.profile');
    Route::patch('/seller/shop/profile', [ShopController::class, 'update'])->name('seller.shops.profile.update');
    Route::get('/seller/center/{section?}', [SellerCenterController::class, 'index'])
        ->where('section', 'overview|products|create|orders|earnings')
        ->name('seller.center');
    Route::patch('/seller/products/{product}', [SellerCenterController::class, 'updateProduct'])->name('seller.products.update');
    Route::patch('/seller/products/{product}/archive', [SellerCenterController::class, 'archiveProduct'])->name('seller.products.archive');
    Route::patch('/orders/{order}/complete', [MarketplaceController::class, 'completeOrder'])->name('orders.complete');
    Route::patch('/orders/{order}/dispute', [MarketplaceController::class, 'submitDispute'])->name('orders.dispute');

    Route::post('/cart', [MarketplaceController::class, 'addToCart'])->name('cart.add');
    Route::patch('/cart/{cart}', [MarketplaceController::class, 'updateCart'])->name('cart.update');
    Route::delete('/cart/{cart}', [MarketplaceController::class, 'removeCart'])->name('cart.remove');

    // Checkout, Midtrans Snap & Simpan Alamat Permanen
    Route::post('/checkout', [MarketplaceController::class, 'checkout'])->name('checkout.store');
    Route::post('/midtrans/confirm', [MarketplaceController::class, 'confirmMidtransPayment'])->name('midtrans.confirm');
    Route::post('/checkout/addresses', [MarketplaceController::class, 'storeAddress'])->name('checkout.addresses.store');
    Route::delete('/checkout/addresses/{id}', [MarketplaceController::class, 'destroyAddress'])->name('checkout.addresses.destroy');

    Route::post('/measurements', [MarketplaceController::class, 'storeMeasurement'])->name('measurements.store');

    Route::post('/seller/products', [MarketplaceController::class, 'storeProduct'])->name('seller.products.store');
    Route::patch('/seller/orders/{order}/status', [MarketplaceController::class, 'updateOrderStatus'])->name('seller.orders.status');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__ . '/auth.php';
