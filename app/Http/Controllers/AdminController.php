<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\Shop;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class AdminController extends Controller
{
    private function authorizeAdmin(): void
    {
        if (! Auth::check() || ! in_array(Auth::user()->role, ['super_admin', 'admin'])) {
            abort(403, 'Akses khusus Administrator Nusaluxe.');
        }
    }

    private function authorizeSuperAdmin(): void
    {
        if (! Auth::check() || Auth::user()->role !== 'super_admin') {
            abort(403, 'Tindakan ini hanya diizinkan untuk Super Admin.');
        }
    }

    private function getCommissionPercent(): float
    {
        $val = DB::table('platform_settings')
            ->where('key', 'commission_rate_percent')
            ->value('value');

        return $val !== null ? (float) $val : 5.0;
    }

    private function computeOrderCommission(Order $order, float $commissionPct): float
    {
        $recorded = (float) $order->platformFeeAmount();
        if ($recorded > 0) {
            return $recorded;
        }

        $subtotal = (float) $order->productSubtotal();
        if ($subtotal <= 0) {
            $subtotal = max(0, (float) $order->grossTotal() - (float) ($order->shipping_cost ?? 0));
        }

        return round($subtotal * ($commissionPct / 100), 2);
    }

    private function isUserAccountActive(User $user): bool
    {
        if (Schema::hasColumn('users', 'is_active')) {
            return (bool) ($user->is_active ?? true);
        }

        return ! str_starts_with((string) $user->remember_token, 'SUSPENDED_');
    }

    private function logAudit(string $action, string $target, ?string $details = null): void
    {
        DB::table('admin_audit_logs')->insert([
            'user_id' => Auth::id(),
            'action' => $action,
            'target' => $target,
            'details' => $details,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function showLoginForm()
    {
        if (Auth::check() && in_array(Auth::user()->role, ['super_admin', 'admin'])) {
            return redirect()->route('admin.index');
        }

        return Inertia::render('Auth/Login', [
            'isAdmin' => true,
        ]);
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            return back()->withErrors([
                'email' => 'Kredensial administrator tidak valid.',
            ])->onlyInput('email');
        }

        if (! $this->isUserAccountActive(Auth::user())) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return back()->withErrors([
                'email' => 'Akun administrator ini sedang dinonaktifkan oleh Super Admin.',
            ])->onlyInput('email');
        }

        if (! in_array(Auth::user()->role, ['super_admin', 'admin'])) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return back()->withErrors([
                'email' => 'Akses ditolak. Akun ini bukan Super Admin atau Admin.',
            ])->onlyInput('email');
        }

        $request->session()->regenerate();
        $this->logAudit('LOGIN_PORTAL', Auth::user()->email, 'Masuk ke Command Centre sebagai ' . Auth::user()->role);

        return redirect()->intended(route('admin.index'));
    }

    public function logout(Request $request)
    {
        if (Auth::check()) {
            $this->logAudit('LOGOUT_PORTAL', Auth::user()->email, 'Keluar dari sesi Command Centre');
        }

        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('admin.login');
    }

    public function index()
    {
        $this->authorizeAdmin();

        $isSuperAdmin = Auth::user()->role === 'super_admin';
        $commissionPct = $this->getCommissionPercent();
        $platformBankInfo = DB::table('platform_settings')->where('key', 'platform_bank_info')->value('value') ?? '';

        $shops = Shop::with('user')->latest()->get();
        $orders = $isSuperAdmin
            ? Order::with(['buyer', 'product.shop'])->latest()->get()
            : collect();
        $products = Product::with(['shop', 'variants'])->latest()->get();
        $rawUsers = User::query()
            ->when(! $isSuperAdmin, fn($query) => $query->whereNotIn('role', ['admin', 'super_admin']))
            ->latest()
            ->get();

        $users = $rawUsers->map(function (User $u) {
            $arr = $u->toArray();
            $arr['is_active'] = $this->isUserAccountActive($u);

            return $arr;
        })->values();

        // Hitung seluruh transaksi penjualan yang sah (menunggu konfirmasi, diproses, dikirim, selesai)
        $soldOrders = $orders->whereIn('status', ['pending_payment', 'processing', 'shipped', 'delivered', 'completed']);
        $validPaidOrders = $orders->whereIn('status', ['processing', 'shipped', 'delivered', 'completed', 'disputed']);
        $inProgressOrders = $orders->whereIn('status', ['pending_payment', 'processing', 'shipped', 'delivered']);
        $completedOrders = $orders->where('status', 'completed');
        $unpaidOrders = $orders->where('status', 'pending_payment');
        $cancelledOrders = $orders->where('status', 'cancelled');

        $totalGmv = $soldOrders->sum(fn(Order $order): float => $order->grossTotal());
        $totalShipping = $soldOrders->sum('shipping_cost');
        $netProductSales = $soldOrders->sum(fn(Order $order): float => $order->productSubtotal());

        // Komisi 5% dari setiap barang terjual:
        // 1. Sudah dilunasi butik
        $realizedCommission = $completedOrders
            ->where('platform_commission_status', 'paid')
            ->sum(fn(Order $order): float => $this->computeOrderCommission($order, $commissionPct));

        // 2. Tagihan komisi aktif (dari pesanan selesai yg belum dilunasi + pesanan terjual yg sedang berjalan)
        $pendingCompletedCommission = $completedOrders
            ->where('platform_commission_status', '!=', 'paid')
            ->sum(fn(Order $order): float => $this->computeOrderCommission($order, $commissionPct));

        $inProgressCommission = $inProgressOrders
            ->sum(fn(Order $order): float => $this->computeOrderCommission($order, $commissionPct));

        $pendingCommission = $pendingCompletedCommission + $inProgressCommission;
        $totalExpectedCommission = $realizedCommission + $pendingCommission;

        $inProgressOrderValue = $inProgressOrders->sum(fn(Order $order): float => $order->grossTotal());
        $unpaidPotentialValue = $unpaidOrders->sum(fn(Order $order): float => $order->grossTotal());

        // Tren 7 Hari Terakhir (sinkron dengan seluruh barang terjual)
        $dailyTrend = $isSuperAdmin ? collect(range(6, 0))->map(function ($daysAgo) use ($soldOrders, $commissionPct) {
            $date = Carbon::today()->subDays($daysAgo);
            $dayOrders = $soldOrders->filter(
                fn($o) => Carbon::parse($o->created_at)->isSameDay($date)
            );
            $gmv = $dayOrders->sum(fn(Order $order): float => $order->grossTotal());
            $commission = $dayOrders->sum(fn(Order $order): float => $this->computeOrderCommission($order, $commissionPct));

            return [
                'date_label' => $date->translatedFormat('d M'),
                'orders' => $dayOrders->count(),
                'gmv' => $gmv,
                'commission' => $commission,
            ];
        })->values() : collect();

        // Buku Besar Settlement Per Butik
        $merchantLedger = $isSuperAdmin ? $shops->map(function ($shop) use ($orders, $commissionPct) {
            $shopOrders = $orders->where('shop_id', $shop->id);
            $shopSold = $shopOrders->whereIn('status', ['pending_payment', 'processing', 'shipped', 'delivered', 'completed']);
            $shopCompleted = $shopOrders->where('status', 'completed');

            $commissionPaid = $shopCompleted
                ->where('platform_commission_status', 'paid')
                ->sum(fn(Order $order): float => $this->computeOrderCommission($order, $commissionPct));

            $commissionDue = $shopSold
                ->filter(fn(Order $o) => ! ($o->status === 'completed' && $o->platform_commission_status === 'paid'))
                ->sum(fn(Order $order): float => $this->computeOrderCommission($order, $commissionPct));

            $grossSold = $shopSold->sum(fn(Order $order): float => $order->productSubtotal());

            return [
                'shop_id' => $shop->id,
                'shop_name' => $shop->name,
                'city_name' => $shop->city_name,
                'owner_name' => $shop->user?->name ?? '-',
                'is_verified' => (bool) $shop->is_verified,
                'total_orders' => $shopSold->count(),
                'gross_completed' => $grossSold,
                'platform_fee_cut' => $commissionDue + $commissionPaid,
                'commission_due' => $commissionDue,
                'commission_paid' => $commissionPaid,
                'net_merchant_share' => max(0, $grossSold - ($commissionDue + $commissionPaid)),
            ];
        })->values() : collect();

        // Enriched Orders
        $enrichedOrders = $isSuperAdmin ? $orders->map(function (Order $order) use ($commissionPct) {
            $arr = $order->toArray();
            $fee = $this->computeOrderCommission($order, $commissionPct);
            $subtotal = $order->productSubtotal();
            $arr['finance'] = [
                'order_total' => $order->grossTotal(),
                'product_subtotal' => $subtotal,
                'platform_fee' => $fee,
                'commission_per_unit' => (int) $order->quantity > 0
                    ? $fee / (int) $order->quantity
                    : 0,
                'merchant_share' => max(0, $subtotal - $fee),
                'commission_status' => $order->platform_commission_status,
            ];

            return $arr;
        })->values() : collect();

        $adminStaff = $isSuperAdmin
            ? User::whereIn('role', ['super_admin', 'admin'])->latest()->get()->map(function (User $u) {
                $arr = $u->toArray();
                $arr['is_active'] = $this->isUserAccountActive($u);

                return $arr;
            })->values()
            : [];

        $auditLogs = $isSuperAdmin
            ? DB::table('admin_audit_logs')
            ->join('users', 'admin_audit_logs.user_id', '=', 'users.id')
            ->select('admin_audit_logs.*', 'users.name as actor_name', 'users.role as actor_role')
            ->orderByDesc('admin_audit_logs.id')
            ->limit(100)
            ->get()
            : [];

        return Inertia::render('Admin/Index', [
            'isSuperAdmin' => $isSuperAdmin,
            'settings' => $isSuperAdmin ? [
                'commission_rate_percent' => $commissionPct,
                'platform_bank_info' => $platformBankInfo,
            ] : [],
            'stats' => [
                'commission_rate_percent' => $isSuperAdmin ? $commissionPct : null,
                'total_gmv' => $isSuperAdmin ? $totalGmv : null,
                'total_shipping' => $isSuperAdmin ? $totalShipping : null,
                'net_product_sales' => $isSuperAdmin ? $netProductSales : null,
                'realized_commission' => $isSuperAdmin ? $realizedCommission : null,
                'pending_commission' => $isSuperAdmin ? $pendingCommission : null,
                'total_expected_commission' => $isSuperAdmin ? $totalExpectedCommission : null,
                'commission_due_orders_count' => $isSuperAdmin ? $soldOrders
                    ->filter(fn(Order $o) => ! ($o->status === 'completed' && $o->platform_commission_status === 'paid'))
                    ->count() : null,
                'in_progress_order_value' => $isSuperAdmin ? $inProgressOrderValue : null,
                'in_progress_orders_count' => $isSuperAdmin ? $inProgressOrders->count() : null,
                'unpaid_potential_value' => $isSuperAdmin ? $unpaidPotentialValue : null,
                'verified_shops' => $shops->where('is_verified', true)->count(),
                'pending_shops' => $shops->where('is_verified', false)->count(),
                'unpaid_orders_count' => $isSuperAdmin ? $unpaidOrders->count() : null,
                'escrow_orders_count' => $isSuperAdmin ? $inProgressOrders->count() : null,
                'completed_orders_count' => $isSuperAdmin ? $completedOrders->count() : null,
                'cancelled_orders_count' => $isSuperAdmin ? $cancelledOrders->count() : null,
                'total_products' => $products->count(),
                'total_users' => $users->count(),
            ],
            'dailyTrend' => $dailyTrend,
            'shops' => $shops,
            'orders' => $enrichedOrders,
            'products' => $products,
            'users' => $users,
            'merchantLedger' => $merchantLedger,
            'adminStaff' => $adminStaff,
            'auditLogs' => $auditLogs,
        ]);
    }

    public function verifyShop(Shop $shop)
    {
        $this->authorizeAdmin();
        $shop->update([
            'is_verified' => true,
            'status' => 'approved',
        ]);
        $this->logAudit('VERIFY_SHOP', $shop->name, 'Menyetujui verifikasi mitra butik');

        return back()->with('success', "Butik \"{$shop->name}\" resmi disetujui dan tayang di marketplace.");
    }

    public function revokeShop(Shop $shop)
    {
        $this->authorizeAdmin();
        $shop->update([
            'is_verified' => false,
            'status' => 'pending',
        ]);
        $this->logAudit('SUSPEND_SHOP', $shop->name, 'Menangguhkan status verifikasi butik');

        return back()->with('success', "Operasional butik \"{$shop->name}\" ditangguhkan sementara.");
    }

    public function updateShop(Request $request, Shop $shop)
    {
        $this->authorizeAdmin();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'specialty' => ['required', Rule::in(['designer', 'tailor', 'ethnic_artisan', 'atelier'])],
            'city_name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:1000'],
            'portfolio_url' => ['nullable', 'url', 'max:255'],
        ]);

        $validated['slug'] = Str::slug($validated['name']) . '-' . $shop->id;
        $shop->update($validated);
        $this->logAudit('UPDATE_SHOP', $shop->name, 'Memperbarui informasi butik');

        return back()->with('success', "Profil butik {$shop->name} berhasil diperbarui.");
    }

    public function forceCompleteOrder(Order $order)
    {
        $this->authorizeSuperAdmin();
        $commissionPct = $this->getCommissionPercent();
        $fee = $this->computeOrderCommission($order, $commissionPct);

        if (in_array($order->status, ['pending_payment', 'processing', 'shipped', 'delivered'], true)) {
            $order->update([
                'status' => 'completed',
                'platform_fee' => $fee,
                'platform_commission' => $fee,
                'platform_commission_status' => $fee > 0 ? 'unpaid' : 'paid',
                'platform_commission_paid_at' => $fee > 0 ? null : now(),
            ]);
            $this->logAudit('FORCE_COMPLETE', $order->order_code, 'Menyelesaikan pesanan; komisi butik ditagihkan terpisah kepada Nusaluxe');
        }

        return back()->with('success', "Pesanan {$order->order_code} ditandai selesai.");
    }

    public function cancelOrder(Order $order)
    {
        $this->authorizeSuperAdmin();

        if (in_array($order->status, ['pending_payment', 'processing'], true)) {
            $order->update([
                'status' => 'cancelled',
                'platform_commission_status' => 'not_due',
            ]);
            $this->logAudit('CANCEL_ORDER', $order->order_code, 'Membatalkan pesanan');
        }

        return back()->with('success', "Pesanan {$order->order_code} dibatalkan.");
    }

    public function resolveDisputeRefund(Order $order)
    {
        $this->authorizeSuperAdmin();

        abort_unless($order->status === 'disputed', 422, 'Hanya pesanan bersengketa yang dapat diputuskan.');

        $order->update([
            'status' => 'cancelled',
            'platform_commission_status' => 'not_due',
        ]);
        $this->logAudit('RESOLVE_DISPUTE_CANCEL', $order->order_code, 'Sengketa diputuskan untuk pembeli');

        return back()->with('success', 'Sengketa diputuskan untuk pembeli.');
    }

    public function resolveDisputeRelease(Order $order)
    {
        $this->authorizeSuperAdmin();

        abort_unless($order->status === 'disputed', 422, 'Hanya pesanan bersengketa yang dapat diputuskan.');
        $commissionPct = $this->getCommissionPercent();
        $fee = $this->computeOrderCommission($order, $commissionPct);

        $order->update([
            'status' => 'completed',
            'platform_fee' => $fee,
            'platform_commission' => $fee,
            'platform_commission_status' => $fee > 0 ? 'unpaid' : 'paid',
            'platform_commission_paid_at' => $fee > 0 ? null : now(),
        ]);
        $this->logAudit('RESOLVE_DISPUTE_COMPLETE', $order->order_code, 'Sengketa diputuskan selesai; komisi dicatat sebagai tagihan butik kepada Nusaluxe');

        return back()->with('success', 'Sengketa diselesaikan.');
    }

    public function markCommissionPaid(Order $order)
    {
        $this->authorizeSuperAdmin();
        $commissionPct = $this->getCommissionPercent();

        DB::transaction(function () use ($order, $commissionPct): void {
            $lockedOrder = Order::query()->lockForUpdate()->findOrFail($order->id);
            $fee = $this->computeOrderCommission($lockedOrder, $commissionPct);

            abort_unless(
                $lockedOrder->platform_commission_status !== 'paid',
                422,
                'Komisi pesanan ini sudah tercatat lunas.',
            );

            $lockedOrder->update([
                'status' => 'completed',
                'platform_fee' => $fee,
                'platform_commission' => $fee,
                'platform_commission_status' => 'paid',
                'platform_commission_paid_at' => now(),
            ]);

            $this->logAudit(
                'MARK_COMMISSION_PAID',
                $lockedOrder->order_code,
                'Super Admin mengonfirmasi pelunasan komisi Nusaluxe sebesar Rp ' . number_format($fee, 0, ',', '.'),
            );
        });

        return back()->with('success', 'Pelunasan komisi Nusaluxe berhasil dicatat.');
    }

    /**
     * Toggle Nonaktifkan / Aktifkan Kembali Produk oleh Admin & Super Admin
     */
    public function destroyProduct(Product $product)
    {
        $this->authorizeAdmin();
        $nextActive = ! (bool) $product->is_active;
        $product->update(['is_active' => $nextActive]);

        if ($nextActive) {
            $this->logAudit('ACTIVATE_PRODUCT', $product->name, 'Mengaktifkan kembali produk di katalog');

            return back()->with('success', "Produk \"{$product->name}\" berhasil diaktifkan kembali di katalog.");
        }

        $this->logAudit('TAKEDOWN_PRODUCT', $product->name, 'Menonaktifkan produk dari katalog tanpa menghapus riwayat pesanan');

        return back()->with('success', "Produk \"{$product->name}\" dinonaktifkan dari katalog.");
    }

    public function updateProduct(Request $request, Product $product)
    {
        $this->authorizeAdmin();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'string', 'max:60'],
            'material' => ['required', 'string', 'max:120'],
            'description' => ['required', 'string', 'max:1000'],
            'price' => ['required', 'numeric', 'min:10000'],
            'is_active' => ['required', 'boolean'],
        ]);

        $category = Category::firstOrCreate(
            ['slug' => Str::slug($validated['category'])],
            ['name' => $validated['category']],
        );

        $product->update([
            'category_id' => $category->id,
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name']) . '-' . $product->id,
            'category' => $validated['category'],
            'material' => $validated['material'],
            'description' => $validated['description'],
            'is_active' => $validated['is_active'],
        ]);
        $product->variants()->update(['price' => $validated['price']]);
        $this->logAudit('UPDATE_PRODUCT', $product->name, 'Memperbarui produk dan harga seluruh ukuran');

        return back()->with('success', "Produk {$product->name} berhasil diperbarui.");
    }

    public function updateUser(Request $request, User $user)
    {
        $this->authorizeAdmin();

        abort_if(
            $user->id === Auth::id() || $user->role === 'super_admin',
            403,
            'Akun Super Admin tidak dapat diubah dari direktori pengguna.',
        );
        abort_if(
            $user->role === 'admin' && Auth::user()->role !== 'super_admin',
            403,
            'Hanya Super Admin yang dapat mengelola akun staf admin.',
        );

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'max:30'],
        ]);

        $user->update($validated);
        $this->logAudit('UPDATE_USER', $user->email, 'Memperbarui profil akun pengguna');

        return back()->with('success', "Profil {$user->name} berhasil diperbarui.");
    }

    /**
     * Toggle Nonaktifkan / Aktifkan Kembali Akun Pengguna & Butik Tanpa Menghapus Data
     */
    public function destroyUser(User $user)
    {
        $this->authorizeAdmin();

        abort_if(
            $user->id === Auth::id() || $user->role === 'super_admin',
            403,
            'Akun Super Admin tidak dapat dinonaktifkan.',
        );
        abort_if(
            $user->role === 'admin' && Auth::user()->role !== 'super_admin',
            403,
            'Hanya Super Admin yang dapat mengelola akun staf admin.',
        );

        $currentlyActive = $this->isUserAccountActive($user);
        $nextActive = ! $currentlyActive;

        DB::transaction(function () use ($user, $nextActive): void {
            if (Schema::hasColumn('users', 'is_active')) {
                $user->forceFill(['is_active' => $nextActive])->save();
            } else {
                $user->forceFill([
                    'remember_token' => $nextActive ? null : 'SUSPENDED_' . Str::random(24),
                ])->save();
            }

            if (! $nextActive && Schema::hasTable('sessions')) {
                DB::table('sessions')->where('user_id', $user->id)->delete();
            }

            $shop = Shop::where('user_id', $user->id)->first();
            if ($shop) {
                if (! $nextActive) {
                    $shop->update([
                        'status' => 'rejected',
                        'is_verified' => false,
                    ]);
                    $shop->products()->update(['is_active' => false]);
                } else {
                    $shop->update([
                        'status' => 'approved',
                        'is_verified' => true,
                    ]);
                    $shop->products()->update(['is_active' => true]);
                }
            }
        });

        if ($nextActive) {
            $this->logAudit('ACTIVATE_USER', $user->email, 'Mengaktifkan kembali akun pengguna beserta butik terkait');

            return back()->with('success', "Akun {$user->email} berhasil diaktifkan kembali.");
        }

        $this->logAudit('SUSPEND_USER', $user->email, 'Menonaktifkan sementara akun pengguna (dapat diaktifkan kembali)');

        return back()->with('success', "Akun {$user->email} dinonaktifkan dan dapat diaktifkan kembali kapan saja.");
    }

    // =========================================================================
    // AKSI KHUSUS SUPER ADMIN
    // =========================================================================
    public function storeStaff(Request $request)
    {
        $this->authorizeSuperAdmin();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $staff = new User;
        $staff->forceFill([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => 'admin',
        ])->save();

        $this->logAudit('CREATE_ADMIN_STAFF', $validated['email'], 'Menambahkan akun staf admin operasional baru');

        return back()->with('success', "Akun staf Admin \"{$validated['name']}\" berhasil dibuat.");
    }

    public function destroyStaff(User $user)
    {
        $this->authorizeSuperAdmin();

        if ($user->id === Auth::id() || $user->role === 'super_admin') {
            return back()->withErrors(['staff' => 'Akun Super Admin utama tidak dapat dinonaktifkan.']);
        }

        $currentlyActive = $this->isUserAccountActive($user);
        $nextActive = ! $currentlyActive;

        if (Schema::hasColumn('users', 'is_active')) {
            $user->forceFill(['is_active' => $nextActive])->save();
        } else {
            $user->forceFill([
                'remember_token' => $nextActive ? null : 'SUSPENDED_' . Str::random(24),
            ])->save();
        }

        if (! $nextActive && Schema::hasTable('sessions')) {
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        if ($nextActive) {
            $this->logAudit('ACTIVATE_ADMIN_STAFF', $user->email, 'Mengaktifkan kembali akses akun staf admin');

            return back()->with('success', "Akses staf Admin ({$user->email}) berhasil diaktifkan kembali.");
        }

        $this->logAudit('SUSPEND_ADMIN_STAFF', $user->email, 'Menonaktifkan sementara akses staf admin');

        return back()->with('success', "Akses staf Admin ({$user->email}) dinonaktifkan sementara.");
    }

    public function updateStaff(Request $request, User $user)
    {
        $this->authorizeSuperAdmin();
        abort_unless($user->role === 'admin', 404);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:8'],
        ]);

        $user->name = $validated['name'];
        $user->email = $validated['email'];

        if (! empty($validated['password'])) {
            $user->password = Hash::make($validated['password']);
        }

        $user->save();
        $this->logAudit('UPDATE_ADMIN_STAFF', $user->email, 'Memperbarui profil staf admin operasional');

        return back()->with('success', "Profil admin {$user->name} berhasil diperbarui.");
    }

    public function updateSettings(Request $request)
    {
        $this->authorizeSuperAdmin();

        $validated = $request->validate([
            'commission_rate_percent' => ['required', 'numeric', 'min:0', 'max:50'],
            'platform_bank_info' => ['required', 'string', 'max:255'],
        ]);

        DB::table('platform_settings')->updateOrInsert(
            ['key' => 'commission_rate_percent'],
            ['value' => (string) $validated['commission_rate_percent'], 'updated_at' => now()]
        );

        DB::table('platform_settings')->updateOrInsert(
            ['key' => 'platform_bank_info'],
            ['value' => $validated['platform_bank_info'], 'updated_at' => now()]
        );

        $this->logAudit(
            'UPDATE_PLATFORM_POLICY',
            'Commission: ' . $validated['commission_rate_percent'] . '%',
            'Memperbarui tarif komisi per unit dan instruksi pelunasan komisi butik'
        );

        return back()->with('success', 'Tarif komisi dan instruksi pelunasan ke Nusaluxe berhasil diperbarui.');
    }
}
