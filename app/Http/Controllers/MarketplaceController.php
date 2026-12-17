<?php

namespace App\Http\Controllers;

use App\Models\BodyMeasurement;
use App\Models\Cart;
use App\Models\Category;
use App\Models\Order;
use App\Models\ParentOrder;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Shop;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use JsonException;

class MarketplaceController extends Controller
{
    public function cartPage(Request $request): Response
    {
        $cartItems = Cart::with(['product.shop', 'product.variants'])
            ->whereBelongsTo($request->user())
            ->latest()
            ->get();

        return Inertia::render('Cart/Index', ['cartItems' => $cartItems]);
    }

    public function checkoutPage(Request $request): Response|RedirectResponse
    {
        $requestedIds = collect($request->query('cart_ids', []))
            ->filter(fn($id): bool => is_numeric($id))
            ->map(fn($id): int => (int) $id)
            ->unique()
            ->values();

        $cartItems = Cart::with(['product.shop', 'product.variants'])
            ->whereBelongsTo($request->user())
            ->when($requestedIds->isNotEmpty(), fn($query) => $query->whereIn('id', $requestedIds))
            ->latest()
            ->get();

        if ($cartItems->isEmpty()) {
            return redirect()->route('akun.index')
                ->with('success', 'Pesanan Anda sudah tercatat. Silakan pantau status pesanan di sini.');
        }

        // Validasi stok sebelum masuk halaman checkout
        foreach ($cartItems as $item) {
            if (! $item->product || ! $item->product->is_active) {
                return redirect()->route('cart.index')
                    ->withErrors(['cart_ids' => 'Salah satu barang sudah tidak aktif di katalog.']);
            }

            if ($item->order_type === 'ready') {
                $variant = $item->product->variants->firstWhere('size_label', $item->standard_size);
                if (! $variant || (int) $variant->stock < (int) $item->quantity || (int) $variant->stock <= 0) {
                    return redirect()->route('cart.index')
                        ->withErrors(['cart_ids' => "Stok untuk {$item->product->name} (Ukuran {$item->standard_size}) sudah habis atau tidak mencukupi."]);
                }
            } else {
                $totalStock = (int) $item->product->variants->sum('stock');
                if ($totalStock < (int) $item->quantity || $totalStock <= 0) {
                    return redirect()->route('cart.index')
                        ->withErrors(['cart_ids' => "Stok untuk {$item->product->name} sudah habis atau tidak mencukupi."]);
                }
            }
        }

        return Inertia::render('Checkout/Index', [
            'cartItems' => $cartItems,
            'addresses' => $request->user()->deliveryAddresses()
                ->orderByDesc('is_default')
                ->latest()
                ->get(),
            'cartIds' => $cartItems->modelKeys(),
            'midtrans' => [
                'client_key' => env('MIDTRANS_CLIENT_KEY', ''),
                'is_production' => filter_var(env('MIDTRANS_IS_PRODUCTION', false), FILTER_VALIDATE_BOOLEAN),
            ],
        ]);
    }

    /**
     * Simpan Alamat Pengiriman Permanen ke Database (dipanggil dari modal Checkout)
     */
    public function storeAddress(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'recipient_name' => ['required', 'string', 'max:150'],
            'phone' => ['required', 'string', 'max:30'],
            'street_address' => ['required', 'string', 'max:255'],
            'destination_id' => ['nullable', 'string', 'max:40'],
            'province' => ['required', 'string', 'max:100'],
            'regency' => ['required', 'string', 'max:100'],
            'district' => ['nullable', 'string', 'max:100'],
            'village' => ['nullable', 'string', 'max:100'],
            'postal_code' => ['required', 'string', 'max:10'],
            'is_default' => ['nullable', 'boolean'],
        ]);

        $user = $request->user();
        $setAsDefault = (bool) ($validated['is_default'] ?? false);

        if ($setAsDefault) {
            $user->deliveryAddresses()->update(['is_default' => false]);
        }

        $existing = $user->deliveryAddresses()
            ->where('street_address', $validated['street_address'])
            ->where('regency', $validated['regency'])
            ->first();

        $payload = [
            'recipient_name' => $validated['recipient_name'],
            'phone' => $validated['phone'],
            'street_address' => $validated['street_address'],
            'destination_id' => $validated['destination_id'] ?: 'ID-WIL',
            'province' => $validated['province'],
            'regency' => $validated['regency'],
            'district' => $validated['district'] ?? '',
            'village' => $validated['village'] ?? '',
            'postal_code' => $validated['postal_code'],
            'is_default' => $setAsDefault || ! $user->deliveryAddresses()->exists(),
        ];

        if ($existing) {
            $existing->update($payload);
        } else {
            $user->deliveryAddresses()->create($payload);
        }

        return back()->with('success', 'Alamat berhasil disimpan ke akun Anda.');
    }

    /**
     * Hapus Alamat Tersimpan dari Akun
     */
    public function destroyAddress(Request $request, int $id): RedirectResponse
    {
        $request->user()->deliveryAddresses()->whereKey($id)->delete();

        return back()->with('success', 'Alamat berhasil dihapus.');
    }

    public function index(Request $request): Response
    {
        $user = $request->user();

        $products = Schema::hasTable('products')
            ? Product::with(['shop:id,name,city_id,city_name,is_verified,status', 'variants'])
            ->where('is_active', true)
            ->whereHas('shop', fn($query) => $query
                ->where('is_verified', true)
                ->where('status', 'approved'))
            ->latest()
            ->get()
            : [];

        $myShop = ($user && Schema::hasTable('shops'))
            ? Shop::where('user_id', $user->id)->first()
            : null;

        $myMeasurements = ($user && Schema::hasTable('body_measurements'))
            ? BodyMeasurement::where('user_id', $user->id)->latest()->get()
            : [];

        $carts = ($user && Schema::hasTable('carts'))
            ? Cart::with(['product.shop:id,name,city_id,city_name', 'product.variants', 'measurement'])
            ->where('user_id', $user->id)
            ->latest()
            ->get()
            : [];

        $pendingShops = ($user && in_array($user->role, ['super_admin', 'admin']) && Schema::hasTable('shops'))
            ? Shop::with('user:id,name,email,phone')->where('is_verified', false)->latest()->get()
            : [];

        return Inertia::render('Welcome', [
            'products' => $products,
            'myShop' => $myShop,
            'myMeasurements' => $myMeasurements,
            'carts' => $carts,
            'pendingShops' => $pendingShops,
        ]);
    }

    /**
     * Halaman Profil, Status Pesanan Pembeli, & Dompet Saldo Penjual (/akun)
     */
    public function profilePage(Request $request): Response
    {
        $user = $request->user();

        $myShop = Schema::hasTable('shops')
            ? Shop::where('user_id', $user->id)->first()
            : null;

        $myMeasurements = Schema::hasTable('body_measurements')
            ? BodyMeasurement::where('user_id', $user->id)->latest()->get()
            : [];

        $cartsCount = Schema::hasTable('carts')
            ? Cart::where('user_id', $user->id)->sum('quantity')
            : 0;

        $orderOwnerCol = Schema::hasTable('orders')
            ? (Schema::hasColumn('orders', 'user_id') ? 'user_id' : (Schema::hasColumn('orders', 'buyer_id') ? 'buyer_id' : null))
            : null;

        $orders = $orderOwnerCol
            ? Order::with(['product:id,name,image_path,category', 'shop:id,name,city_name', 'measurement'])
            ->where($orderOwnerCol, $user->id)
            ->latest()
            ->get()
            : [];

        $addresses = $user->deliveryAddresses()
            ->orderByDesc('is_default')
            ->latest()
            ->get();

        return Inertia::render('Profile/BuyerProfil', [
            'orders' => $orders,
            'myMeasurements' => $myMeasurements,
            'myShop' => $myShop,
            'cartsCount' => (int) $cartsCount,
            'addresses' => $addresses,
        ]);
    }

    /**
     * Masukkan Produk ke Keranjang (Otomatis gabung & blokir jika stok habis)
     */
    public function addToCart(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'order_type' => ['required', 'in:ready,custom'],
            'standard_size' => ['required_if:order_type,ready', 'nullable', 'string', 'max:10'],
            'body_measurement_id' => ['required_if:order_type,custom', 'nullable', 'exists:body_measurements,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:20'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $isAvailable = Product::whereKey($validated['product_id'])
            ->where('is_active', true)
            ->whereHas('shop', fn($query) => $query
                ->where('is_verified', true)
                ->where('status', 'approved'))
            ->exists();

        if (! $isAvailable) {
            return back()->withErrors([
                'product_id' => 'Produk hanya dapat dibeli dari butik yang sudah disetujui.',
            ]);
        }

        $variantQuery = ProductVariant::where('product_id', $validated['product_id'])
            ->orderByDesc('stock')
            ->orderBy('price');

        if ($validated['order_type'] === 'ready') {
            $variantQuery->where('size_label', $validated['standard_size']);
        }

        $variant = $variantQuery->first();

        if (! $variant || (int) $variant->stock <= 0 || (int) $variant->stock < (int) $validated['quantity']) {
            return back()->withErrors([
                'standard_size' => 'Stok ukuran ini sudah habis atau tidak mencukupi.',
            ]);
        }

        if ($validated['order_type'] === 'custom') {
            $measurementBelongsToBuyer = BodyMeasurement::whereKey($validated['body_measurement_id'])
                ->where('user_id', $request->user()->id)
                ->exists();

            if (! $measurementBelongsToBuyer) {
                abort(403, 'Ukuran tubuh yang dipilih bukan milik akun Anda.');
            }
        }

        $existingCart = Cart::where('user_id', $request->user()->id)
            ->where('product_id', $validated['product_id'])
            ->where('order_type', $validated['order_type'])
            ->when(
                $validated['order_type'] === 'ready',
                fn($q) => $q->where('standard_size', $validated['standard_size']),
                fn($q) => $q->where('body_measurement_id', $validated['body_measurement_id'])
            )
            ->first();

        if ($existingCart) {
            $maxAllowed = min(20, (int) $variant->stock);

            $newQuantity = $existingCart->quantity + (int) $validated['quantity'];

            if ($newQuantity > $maxAllowed) {
                return back()->withErrors([
                    'quantity' => "Total jumlah di keranjang melebihi batas stok tersedia ({$maxAllowed} item).",
                ]);
            }

            $existingCart->update([
                'quantity' => $newQuantity,
                'notes' => ! empty($validated['notes']) ? $validated['notes'] : $existingCart->notes,
            ]);

            return back()->with('success', "Jumlah karya di keranjang diperbarui menjadi {$newQuantity} item.");
        }

        Cart::create([
            'user_id' => $request->user()->id,
            'product_id' => $validated['product_id'],
            'order_type' => $validated['order_type'],
            'standard_size' => $validated['order_type'] === 'ready' ? $validated['standard_size'] : null,
            'body_measurement_id' => $validated['order_type'] === 'custom' ? $validated['body_measurement_id'] : null,
            'quantity' => $validated['quantity'],
            'notes' => $validated['notes'] ?? null,
        ]);

        return back()->with('success', 'Karya berhasil ditambahkan ke Keranjang Belanja.');
    }

    public function updateCart(Request $request, Cart $cart): RedirectResponse
    {
        if ($cart->user_id !== $request->user()->id) {
            abort(403);
        }

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:20'],
        ]);

        if ($cart->order_type === 'ready') {
            $variant = ProductVariant::where('product_id', $cart->product_id)
                ->where('size_label', $cart->standard_size)
                ->first();

            if (! $variant || (int) $variant->stock < (int) $validated['quantity']) {
                return back()->withErrors([
                    'quantity' => 'Stok tidak mencukupi untuk jumlah yang diminta.',
                ]);
            }
        }

        $cart->update(['quantity' => $validated['quantity']]);

        return back();
    }

    public function removeCart(Request $request, Cart $cart): RedirectResponse
    {
        if ($cart->user_id !== $request->user()->id) {
            abort(403);
        }

        $cart->delete();

        return back()->with('success', 'Item dihapus dari keranjang.');
    }

    /**
     * Checkout (CO) dengan Pilihan Midtrans Snap atau COD (Bayar di Tempat)
     */
    public function checkout(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'cart_ids' => ['required', 'array', 'min:1'],
            'cart_ids.*' => ['required', 'integer'],
            'quote_token' => ['nullable', 'string', 'max:5000'],
            'shipping_courier' => ['nullable', 'string', 'max:150'],
            'shipping_cost' => ['nullable', 'numeric', 'min:0'],
            'payment_method' => ['nullable', 'string', 'max:150'],
            'buyer_notes' => ['nullable', 'string', 'max:500'],
            'address.recipient_name' => ['required', 'string', 'max:150'],
            'address.phone' => ['required', 'string', 'max:30'],
            'address.street_address' => ['required', 'string', 'max:255'],
            'address.destination_id' => ['nullable', 'string', 'max:40'],
            'address.province' => ['required', 'string', 'max:100'],
            'address.regency' => ['required', 'string', 'max:100'],
            'address.district' => ['nullable', 'string', 'max:100'],
            'address.village' => ['nullable', 'string', 'max:100'],
            'address.postal_code' => ['required', 'string', 'max:10'],
            'address.is_default' => ['nullable', 'boolean'],
        ]);

        $user = $request->user();
        $paymentMethodInput = $validated['payment_method'] ?: 'Midtrans Snap (VA / QRIS / Kartu)';
        $isCod = str_contains(strtoupper($paymentMethodInput), 'COD');

        // Jika item keranjang sudah terlanjur dibuat menjadi ParentOrder, gunakan pesanan tersebut
        $existingCartCount = Cart::where('user_id', $user->id)
            ->whereIn('id', $validated['cart_ids'])
            ->count();

        if ($existingCartCount === 0) {
            $recentUnpaidParent = ParentOrder::where('user_id', $user->id)
                ->where('payment_status', 'unpaid')
                ->latest()
                ->first();

            if ($recentUnpaidParent) {
                if ($isCod) {
                    Order::where('parent_order_id', $recentUnpaidParent->id)
                        ->where('status', 'pending_payment')
                        ->update([
                            'status' => 'processing',
                            'payment_method' => $paymentMethodInput,
                        ]);

                    if ($request->wantsJson()) {
                        return response()->json([
                            'invoice_number' => $recentUnpaidParent->invoice_number,
                            'is_cod' => true,
                            'snap_token' => null,
                            'redirect_url' => route('akun.index'),
                        ]);
                    }

                    return redirect()->route('akun.index')->with(
                        'success',
                        'Pesanan COD berhasil dikonfirmasi!',
                    );
                }

                $existingSnap = Schema::hasColumn('parent_orders', 'snap_token')
                    ? $recentUnpaidParent->snap_token
                    : null;

                if (! empty($existingSnap) && $request->wantsJson()) {
                    return response()->json([
                        'invoice_number' => $recentUnpaidParent->invoice_number,
                        'is_cod' => false,
                        'snap_token' => $existingSnap,
                        'redirect_url' => route('akun.index'),
                    ]);
                }

                if ($request->wantsJson()) {
                    return response()->json([
                        'invoice_number' => $recentUnpaidParent->invoice_number,
                        'is_cod' => false,
                        'snap_token' => null,
                        'redirect_url' => route('akun.index'),
                    ]);
                }

                return redirect()->route('akun.index');
            }
        }

        $quote = null;
        if (! empty($validated['quote_token'])) {
            try {
                $decoded = json_decode(
                    Crypt::decryptString($validated['quote_token']),
                    true,
                    512,
                    JSON_THROW_ON_ERROR,
                );
                if (
                    is_array($decoded)
                    && (int) ($decoded['user_id'] ?? 0) === (int) $user->id
                    && is_array($decoded['shop_shipping'] ?? null)
                ) {
                    $quote = $decoded;
                }
            } catch (DecryptException | JsonException) {
                $quote = null;
            }
        }

        $commissionPercent = Schema::hasTable('platform_settings')
            ? (float) (DB::table('platform_settings')->where('key', 'commission_rate_percent')->value('value') ?? 5)
            : 5.0;

        $checkoutError = null;
        $createdParentOrder = null;
        $midtransItems = [];

        DB::transaction(function () use ($validated, $user, $commissionPercent, $quote, $paymentMethodInput, $isCod, &$checkoutError, &$createdParentOrder, &$midtransItems): void {
            $cartItems = Cart::with(['product.shop'])
                ->where('user_id', $user->id)
                ->whereIn('id', $validated['cart_ids'])
                ->lockForUpdate()
                ->get();

            if ($cartItems->isEmpty()) {
                $checkoutError = 'Barang di keranjang sudah diproses menjadi pesanan. Silakan cek halaman Pesanan Saya.';

                return;
            }

            foreach ($cartItems as $item) {
                if (! $item->product || ! $item->product->is_active || ! $item->product->shop?->is_verified || $item->product->shop?->status !== 'approved') {
                    $checkoutError = 'Salah satu produk atau butik tidak lagi tersedia untuk transaksi.';

                    return;
                }
            }

            $shopShipping = [];
            if ($quote !== null && is_array($quote['shop_shipping'] ?? null)) {
                $shopShipping = $quote['shop_shipping'];
            } else {
                $uniqueShopIds = $cartItems->pluck('product.shop_id')->unique()->values();
                $totalShippingInput = (int) round((float) ($validated['shipping_cost'] ?? 0));
                $perShopCost = $uniqueShopIds->count() > 0
                    ? (int) floor($totalShippingInput / $uniqueShopIds->count())
                    : 0;
                $remainder = $totalShippingInput - ($perShopCost * $uniqueShopIds->count());

                foreach ($uniqueShopIds as $idx => $sId) {
                    $shopShipping[(string) $sId] = $perShopCost + ($idx === 0 ? $remainder : 0);
                }
            }

            $courierName = $quote['courier_name'] ?? ($validated['shipping_courier'] ?: 'Reguler');
            $courierCode = $quote['courier_code'] ?? (str_contains(strtolower($courierName), 'express') ? 'exp' : 'reg');

            $cartLines = [];
            foreach ($cartItems as $item) {
                $variantQuery = ProductVariant::where('product_id', $item->product_id)
                    ->orderByDesc('stock')
                    ->orderBy('price');

                if ($item->order_type === 'ready') {
                    $variantQuery->where('size_label', $item->standard_size);
                }

                $variant = $variantQuery->lockForUpdate()->first();

                if (! $variant || (int) $variant->stock <= 0 || (int) $variant->stock < (int) $item->quantity) {
                    $checkoutError = "Stok produk {$item->product->name} sudah habis atau tidak mencukupi untuk ukuran yang dipilih.";

                    return;
                }

                $cartLines[$item->id] = [
                    'variant' => $variant,
                    'unit_price' => (int) round((float) $variant->price),
                ];
            }

            $productSubtotals = $cartItems->map(
                fn(Cart $item): int => $cartLines[$item->id]['unit_price'] * (int) $item->quantity
            );
            $shippingCost = array_sum(array_map('intval', $shopShipping));
            $address = $validated['address'];
            $destinationId = $address['destination_id'] ?: 'ID-REG';
            $setAsDefault = (bool) ($address['is_default'] ?? false);

            $formattedAddress = implode(', ', array_filter([
                $address['street_address'],
                $address['village'] ?? '',
                $address['district'] ?? '',
                $address['regency'],
                $address['province'],
                $address['postal_code'],
            ]));

            if ($setAsDefault) {
                $user->deliveryAddresses()->update(['is_default' => false]);
            }

            $savedAddress = $user->deliveryAddresses()
                ->where('street_address', $address['street_address'])
                ->where('regency', $address['regency'])
                ->first();

            if ($savedAddress) {
                $savedAddress->update([
                    'recipient_name' => $address['recipient_name'],
                    'phone' => $address['phone'],
                    'destination_id' => $destinationId,
                    'province' => $address['province'],
                    'regency' => $address['regency'],
                    'district' => $address['district'] ?? '',
                    'village' => $address['village'] ?? '',
                    'postal_code' => $address['postal_code'],
                    'is_default' => $setAsDefault ? true : $savedAddress->is_default,
                ]);
            } else {
                $user->deliveryAddresses()->create([
                    'recipient_name' => $address['recipient_name'],
                    'phone' => $address['phone'],
                    'street_address' => $address['street_address'],
                    'destination_id' => $destinationId,
                    'province' => $address['province'],
                    'regency' => $address['regency'],
                    'district' => $address['district'] ?? '',
                    'village' => $address['village'] ?? '',
                    'postal_code' => $address['postal_code'],
                    'is_default' => $setAsDefault || ! $user->deliveryAddresses()->exists(),
                ]);
            }

            $invoiceNumber = 'NLX-' . now()->format('Ymd') . '-' . strtoupper(Str::random(6));

            // Gunakan nilai ENUM yang valid pada kolom payment_status ('unpaid' / 'paid')
            $parentOrder = ParentOrder::create([
                'user_id' => $user->id,
                'invoice_number' => $invoiceNumber,
                'grand_total' => $productSubtotals->sum() + $shippingCost,
                'payment_status' => 'unpaid',
                'shipping_address' => $formattedAddress,
            ]);

            $createdParentOrder = $parentOrder;

            $shippingAssigned = [];
            foreach ($cartItems as $index => $item) {
                $shopId = (string) $item->product->shop_id;
                $itemShipping = isset($shippingAssigned[$shopId]) ? 0 : (int) ($shopShipping[$shopId] ?? 0);
                $shippingAssigned[$shopId] = true;
                $quantity = (int) $item->quantity;
                $variant = $cartLines[$item->id]['variant'];
                $unitPrice = $cartLines[$item->id]['unit_price'];
                $subtotal = $productSubtotals[$index];
                $feePerUnit = (int) round($unitPrice * ($commissionPercent / 100));
                $platformFee = $feePerUnit * $quantity;
                $sellerNet = max(0, $subtotal - $platformFee);
                $orderCode = 'NLX-' . strtoupper(Str::random(7));

                $orderData = [
                    'order_code' => $orderCode,
                    'order_number' => $orderCode,
                    'parent_order_id' => $parentOrder->id,
                    'user_id' => $user->id,
                    'shop_id' => $item->product->shop_id,
                    'product_id' => $item->product_id,
                    'quantity' => $quantity,
                    'body_measurement_id' => $item->body_measurement_id,
                    'order_type' => $item->order_type,
                    'standard_size' => $item->standard_size,
                    'subtotal' => $subtotal,
                    'total_amount' => $subtotal + $itemShipping,
                    'shipping_courier' => $courierName,
                    'shipping_cost' => $itemShipping,
                    'courier_code' => $courierCode,
                    'payment_method' => $paymentMethodInput,
                    'shipping_address' => $formattedAddress,
                    'status' => $isCod ? 'processing' : 'pending_payment',
                    'platform_fee' => $platformFee,
                    'platform_commission' => $platformFee,
                    'seller_net_amount' => $sellerNet,
                    'seller_net_income' => $sellerNet,
                    'platform_commission_status' => 'not_due',
                    'buyer_notes' => $validated['buyer_notes'] ?? $item->notes,
                ];

                Order::create($orderData);

                $midtransItems[] = [
                    'id' => 'PROD-' . $item->product_id,
                    'price' => $unitPrice,
                    'quantity' => $quantity,
                    'name' => Str::limit($item->product->name, 48, ''),
                ];

                if ($itemShipping > 0) {
                    $midtransItems[] = [
                        'id' => 'SHIP-' . $shopId,
                        'price' => $itemShipping,
                        'quantity' => 1,
                        'name' => Str::limit('Ongkir ' . $courierName, 48, ''),
                    ];
                }

                $variant->decrement('stock', $quantity);
                $item->delete();
            }
        });

        if ($checkoutError !== null || ! $createdParentOrder) {
            if ($request->wantsJson()) {
                return response()->json(['message' => $checkoutError ?? 'Gagal membuat pesanan.'], 422);
            }

            return back()->withErrors(['cart_ids' => $checkoutError ?? 'Gagal membuat pesanan.']);
        }

        // Jika memilih COD (Bayar di Tempat), langsung selesai tanpa membuka Midtrans
        if ($isCod) {
            if ($request->wantsJson()) {
                return response()->json([
                    'invoice_number' => $createdParentOrder->invoice_number,
                    'is_cod' => true,
                    'snap_token' => null,
                    'redirect_url' => route('akun.index'),
                ]);
            }

            return redirect()->route('akun.index')->with(
                'success',
                'Pesanan COD berhasil dibuat! Butik akan segera memproses karya Anda.',
            );
        }

        // Request Snap Token ke Midtrans Sandbox / Production API
        $serverKey = env('MIDTRANS_SERVER_KEY');
        $isProduction = filter_var(env('MIDTRANS_IS_PRODUCTION', false), FILTER_VALIDATE_BOOLEAN);
        $snapUrl = $isProduction
            ? 'https://app.midtrans.com/snap/v1/transactions'
            : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

        $snapToken = null;
        $snapError = null;

        if (! empty($serverKey)) {
            $address = $validated['address'];
            $payload = [
                'transaction_details' => [
                    'order_id' => $createdParentOrder->invoice_number,
                    'gross_amount' => (int) round((float) $createdParentOrder->grand_total),
                ],
                'item_details' => $midtransItems,
                'customer_details' => [
                    'first_name' => $address['recipient_name'],
                    'email' => $user->email,
                    'phone' => $address['phone'],
                    'shipping_address' => [
                        'first_name' => $address['recipient_name'],
                        'phone' => $address['phone'],
                        'address' => $address['street_address'],
                        'city' => $address['regency'],
                        'postal_code' => $address['postal_code'],
                        'country_code' => 'IDN',
                    ],
                ],
            ];

            try {
                $response = Http::withBasicAuth($serverKey, '')
                    ->withHeaders([
                        'Accept' => 'application/json',
                        'Content-Type' => 'application/json',
                        'X-Override-Notification' => route('midtrans.notification'),
                    ])
                    ->post($snapUrl, $payload);

                if ($response->successful()) {
                    $snapToken = $response->json('token');
                    if ($snapToken && Schema::hasColumn('parent_orders', 'snap_token')) {
                        $createdParentOrder->update(['snap_token' => $snapToken]);
                    }
                } else {
                    $snapError = $response->json('error_messages.0') ?? 'Gagal terhubung ke Midtrans.';
                }
            } catch (\Throwable $e) {
                $snapError = 'Koneksi ke Midtrans gagal: ' . $e->getMessage();
            }
        } else {
            $snapError = 'MIDTRANS_SERVER_KEY belum diisi pada file .env.';
        }

        if ($request->wantsJson()) {
            return response()->json([
                'invoice_number' => $createdParentOrder->invoice_number,
                'is_cod' => false,
                'snap_token' => $snapToken,
                'snap_error' => $snapError,
                'redirect_url' => route('akun.index'),
            ]);
        }

        return redirect()->route('akun.index')->with(
            'success',
            'Pesanan berhasil dibuat! Silakan pantau status pesanan dan pembayaran Anda.',
        );
    }

    /**
     * Konfirmasi Pembayaran Sukses dari Callback Frontend Midtrans Snap
     */
    public function confirmMidtransPayment(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'invoice_number' => ['required', 'string', 'max:64'],
            'transaction_status' => ['nullable', 'string', 'max:50'],
            'payment_type' => ['nullable', 'string', 'max:50'],
        ]);

        $parentOrder = ParentOrder::where('invoice_number', $validated['invoice_number'])
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $txStatus = strtolower((string) ($validated['transaction_status'] ?? 'settlement'));
        $isPaid = in_array($txStatus, ['capture', 'settlement', 'success'], true);

        if ($isPaid) {
            DB::transaction(function () use ($parentOrder, $validated): void {
                $parentOrder->update(['payment_status' => 'paid']);

                $methodLabel = ! empty($validated['payment_type'])
                    ? 'Midtrans (' . strtoupper(str_replace('_', ' ', $validated['payment_type'])) . ')'
                    : 'Midtrans Snap (Lunas)';

                Order::where('parent_order_id', $parentOrder->id)
                    ->where('status', 'pending_payment')
                    ->update([
                        'status' => 'processing',
                        'payment_method' => $methodLabel,
                    ]);
            });
        }

        return response()->json([
            'status' => 'ok',
            'paid' => $isPaid,
            'redirect_url' => route('akun.index'),
        ]);
    }

    /**
     * Webhook Resmi Server-to-Server dari Midtrans
     */
    public function midtransNotification(Request $request): JsonResponse
    {
        $payload = $request->all();
        $orderId = (string) ($payload['order_id'] ?? '');
        $statusCode = (string) ($payload['status_code'] ?? '');
        $grossAmount = (string) ($payload['gross_amount'] ?? '');
        $signatureKey = (string) ($payload['signature_key'] ?? '');
        $serverKey = (string) env('MIDTRANS_SERVER_KEY', '');

        if ($serverKey !== '' && $signatureKey !== '') {
            $expectedSignature = hash('sha512', $orderId . $statusCode . $grossAmount . $serverKey);
            if (! hash_equals($expectedSignature, $signatureKey)) {
                return response()->json(['message' => 'Invalid signature'], 403);
            }
        }

        $parentOrder = ParentOrder::where('invoice_number', $orderId)->first();
        if (! $parentOrder) {
            return response()->json(['message' => 'Order not found'], 404);
        }

        $txStatus = strtolower((string) ($payload['transaction_status'] ?? ''));
        $fraudStatus = strtolower((string) ($payload['fraud_status'] ?? 'accept'));

        if (($txStatus === 'capture' && $fraudStatus === 'accept') || $txStatus === 'settlement') {
            $parentOrder->update(['payment_status' => 'paid']);
            Order::where('parent_order_id', $parentOrder->id)
                ->where('status', 'pending_payment')
                ->update([
                    'status' => 'processing',
                    'payment_method' => 'Midtrans (' . strtoupper((string) ($payload['payment_type'] ?? 'SNAP')) . ')',
                ]);
        } elseif (in_array($txStatus, ['cancel', 'deny', 'expire'], true)) {
            $parentOrder->update(['payment_status' => 'failed']);
            Order::where('parent_order_id', $parentOrder->id)
                ->where('status', 'pending_payment')
                ->update([
                    'status' => 'cancelled',
                    'platform_commission_status' => 'not_due',
                ]);
        }

        return response()->json(['message' => 'OK']);
    }

    /**
     * Pembeli Konfirmasi Pesanan Diterima (Selesai)
     */
    public function completeOrder(Request $request, Order $order): RedirectResponse
    {
        $ownerId = $order->user_id ?? $order->buyer_id;
        if ((int) $ownerId !== (int) $request->user()->id) {
            abort(403);
        }

        abort_unless($order->status === 'delivered', 403, 'Pesanan baru dapat diselesaikan setelah ditandai diterima.');

        DB::transaction(function () use ($order): void {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);
            abort_unless($order->status === 'delivered', 403, 'Status pesanan sudah berubah.');

            $order->update([
                'status' => 'completed',
                'platform_commission_status' => $order->platformFeeAmount() > 0 ? 'unpaid' : 'paid',
                'platform_commission_paid_at' => $order->platformFeeAmount() > 0 ? null : now(),
            ]);
        });

        return back()->with('success', 'Pesanan selesai. Komisi butik tercatat sebagai tagihan terpisah kepada Nusaluxe.');
    }

    /**
     * Pembeli Mengajukan Komplain / Sengketa Pesanan
     */
    public function submitDispute(Request $request, Order $order): RedirectResponse
    {
        $ownerId = $order->user_id ?? $order->buyer_id;
        if ((int) $ownerId !== (int) $request->user()->id) {
            abort(403);
        }

        $validated = $request->validate([
            'dispute_reason' => ['required', 'string', 'min:10', 'max:500'],
        ]);

        abort_unless(
            in_array($order->status, ['processing', 'shipped', 'delivered'], true),
            422,
            'Komplain hanya dapat diajukan saat pesanan sedang diproses atau dalam pengiriman.',
        );

        $order->update([
            'status' => 'disputed',
            'dispute_reason' => $validated['dispute_reason'],
        ]);

        return back()->with('success', "Laporan komplain pesanan {$order->order_code} telah diteruskan ke Pusat Resolusi Admin.");
    }

    public function storeMeasurement(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'label' => ['required', 'string', 'max:80'],
            'chest' => ['nullable', 'numeric', 'min:30', 'max:200'],
            'waist' => ['nullable', 'numeric', 'min:30', 'max:200'],
            'hips' => ['nullable', 'numeric', 'min:30', 'max:200'],
            'shoulder' => ['nullable', 'numeric', 'min:20', 'max:100'],
            'sleeve_length' => ['nullable', 'numeric', 'min:10', 'max:120'],
            'dress_length' => ['nullable', 'numeric', 'min:30', 'max:200'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        BodyMeasurement::create([
            ...$validated,
            'user_id' => $request->user()->id,
        ]);

        return back()->with('success', 'Profil ukuran tubuh berhasil disimpan.');
    }

    public function storeProduct(Request $request): RedirectResponse
    {
        $shop = Shop::where('user_id', $request->user()->id)->firstOrFail();

        abort_unless($shop->is_verified && $shop->status === 'approved', 403, 'Butik harus disetujui kurator sebelum menayangkan produk.');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'string', 'max:60'],
            'material' => ['required', 'string', 'max:120'],
            'price' => ['required', 'numeric', 'min:10000'],
            'stock' => ['required', 'integer', 'min:0', 'max:100000'],
            'weight' => ['required', 'integer', 'min:1', 'max:30000'],
            'size_chart' => ['required', 'array', 'min:1'],
            'size_chart.*.size' => ['required', 'string', 'max:20', 'distinct'],
            'size_chart.*.chest_cm' => ['nullable', 'numeric', 'min:1', 'max:300'],
            'size_chart.*.waist_cm' => ['nullable', 'numeric', 'min:1', 'max:300'],
            'size_chart.*.length_cm' => ['nullable', 'numeric', 'min:1', 'max:300'],
            'is_custom_tailor' => ['boolean'],
            'estimated_days' => ['required', 'integer', 'min:1', 'max:90'],
            'description' => ['required', 'string', 'max:1000'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_front' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_back' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_right' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_left' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ]);

        $imagePaths = [];
        foreach (
            [
                'front' => 'image_front',
                'back' => 'image_back',
                'right' => 'image_right',
                'left' => 'image_left',
            ] as $angle => $field
        ) {
            if ($request->hasFile($field)) {
                $imagePaths[$angle] = $request->file($field)->store('products', 'public');
            }
        }

        if ($request->hasFile('image')) {
            $imagePaths['front'] ??= $request->file('image')->store('products', 'public');
        }

        $category = Category::firstOrCreate(
            ['slug' => Str::slug($validated['category'])],
            ['name' => $validated['category']],
        );

        $product = Product::create([
            'shop_id' => $shop->id,
            'category_id' => $category->id,
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name']) . '-' . Str::lower(Str::random(5)),
            'category' => $validated['category'],
            'material' => $validated['material'],
            'weight' => $validated['weight'],
            'is_custom_tailor' => $request->boolean('is_custom_tailor'),
            'estimated_days' => $validated['estimated_days'],
            'description' => $validated['description'],
            'image_path' => $imagePaths['front'] ?? null,
            'images' => $imagePaths,
        ]);

        foreach ($validated['size_chart'] as $sizeRow) {
            $product->variants()->create([
                'size_label' => $sizeRow['size'],
                'chest_cm' => $sizeRow['chest_cm'] ?? null,
                'waist_cm' => $sizeRow['waist_cm'] ?? null,
                'length_cm' => $sizeRow['length_cm'] ?? null,
                'price' => $validated['price'],
                'stock' => $validated['stock'],
            ]);
        }

        return back()->with('success', 'Karya berhasil ditayangkan di katalog Nusaluxe!');
    }

    /**
     * Pembaruan Status Pesanan Butik + Auto-Generate Nomor Resi saat Dikirim
     */
    public function updateOrderStatus(Request $request, Order $order): RedirectResponse
    {
        $shop = Shop::where('user_id', $request->user()->id)->firstOrFail();
        if ($order->shop_id !== $shop->id) {
            abort(403);
        }

        $validated = $request->validate([
            'status' => ['required', 'in:processing,shipped,delivered'],
            'tracking_number' => ['nullable', 'string', 'max:100'],
        ]);

        $allowedTransitions = [
            'pending_payment' => ['processing'],
            'processing' => ['shipped'],
            'shipped' => ['delivered'],
        ];

        if (! in_array($validated['status'], $allowedTransitions[$order->status] ?? [], true)) {
            return back()->withErrors([
                'status' => 'Status pesanan hanya dapat dilanjutkan sesuai tahapan yang tersedia.',
            ]);
        }

        $trackingNumber = trim((string) ($validated['tracking_number'] ?? $order->tracking_number ?? ''));

        if ($validated['status'] === 'shipped' && $trackingNumber === '') {
            $courierPrefix = strtoupper(preg_replace('/[^A-Z0-9]/i', '', (string) ($order->courier_code ?? 'NSL')));
            $courierPrefix = $courierPrefix !== '' ? substr($courierPrefix, 0, 4) : 'NSL';
            $trackingNumber = $courierPrefix . '-' . now()->format('Ymd') . '-' . strtoupper(Str::random(6));
        }

        $order->update([
            'status' => $validated['status'],
            'tracking_number' => $trackingNumber !== '' ? $trackingNumber : null,
        ]);

        if ($validated['status'] === 'processing' && $order->parent_order_id) {
            $pendingSiblings = Order::where('parent_order_id', $order->parent_order_id)
                ->where('status', 'pending_payment')
                ->exists();

            if (! $pendingSiblings) {
                ParentOrder::whereKey($order->parent_order_id)->update(['payment_status' => 'paid']);
            }
        }

        $message = match ($validated['status']) {
            'processing' => 'Pembayaran langsung dikonfirmasi butik. Pesanan mulai diproses.',
            'shipped' => "Pesanan {$order->order_code} dikirim dengan nomor resi {$trackingNumber}.",
            default => "Status pesanan {$order->order_code} diperbarui menjadi diterima.",
        };

        return back()->with('success', $message);
    }
}
