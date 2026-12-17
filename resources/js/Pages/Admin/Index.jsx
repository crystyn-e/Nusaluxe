import React, { useState, useMemo } from "react";
import { Head, Link, router, useForm, usePage } from "@inertiajs/react";
import { motion, AnimatePresence } from "framer-motion";
import {
    LayoutGrid,
    ShoppingBag,
    Wallet,
    Store,
    ShieldAlert,
    Users,
    LogOut,
    Search,
    CheckCircle2,
    Ban,
    Power,
    ShieldCheck,
    MapPin,
    Crown,
    UserPlus,
    History,
    Sliders,
    ArrowUpRight,
    ChevronRight,
    Gem,
    Activity,
} from "lucide-react";

const STATUS_STYLE = {
    pending_payment: {
        label: "Menunggu Konfirmasi Butik",
        dot: "bg-amber-400 shadow-[0_0_10px_#fbbf24]",
        pill: "bg-amber-500/15 text-amber-700 border-amber-400/40",
    },
    processing: {
        label: "Diproses Butik",
        dot: "bg-sky-400 shadow-[0_0_10px_#38bdf8]",
        pill: "bg-sky-500/15 text-sky-700 border-sky-400/40",
    },
    shipped: {
        label: "Dalam Pengiriman",
        dot: "bg-indigo-400 shadow-[0_0_10px_#818cf8]",
        pill: "bg-indigo-500/15 text-indigo-700 border-indigo-400/40",
    },
    delivered: {
        label: "Tiba • Menunggu Konfirmasi Pembeli",
        dot: "bg-cyan-400 shadow-[0_0_10px_#22d3ee]",
        pill: "bg-cyan-500/15 text-cyan-700 border-cyan-400/40",
    },
    disputed: {
        label: "Komplain / Sengketa",
        dot: "bg-rose-500 shadow-[0_0_10px_#f43f5e]",
        pill: "bg-rose-500/15 text-rose-700 border-rose-400/40",
    },
    completed: {
        label: "Selesai",
        dot: "bg-emerald-400 shadow-[0_0_10px_#34d399]",
        pill: "bg-emerald-500/15 text-emerald-700 border-emerald-400/40",
    },
    cancelled: {
        label: "Dibatalkan / Refund",
        dot: "bg-stone-500",
        pill: "bg-stone-200 text-stone-600 border-stone-300",
    },
};

export default function AdminIndex({
    isSuperAdmin = false,
    settings = {},
    stats = {},
    dailyTrend = [],
    shops = [],
    orders = [],
    products = [],
    users = [],
    merchantLedger = [],
    adminStaff = [],
    auditLogs = [],
}) {
    const { auth, flash } = usePage().props;
    const user = auth?.user;

    const [activeMenu, setActiveMenu] = useState("overview");
    const [searchQuery, setSearchQuery] = useState("");
    const [orderFilter, setOrderFilter] = useState("all");
    const [shopFilter, setShopFilter] = useState("all");
    const [editingUserId, setEditingUserId] = useState(null);
    const [editingStaffId, setEditingStaffId] = useState(null);
    const [editingShopId, setEditingShopId] = useState(null);
    const [editingProductId, setEditingProductId] = useState(null);

    const staffForm = useForm({ name: "", email: "", password: "" });
    const staffEditForm = useForm({ name: "", email: "", password: "" });
    const userEditForm = useForm({ name: "", email: "", phone: "" });
    const shopEditForm = useForm({
        name: "",
        specialty: "designer",
        city_name: "",
        description: "",
        portfolio_url: "",
    });
    const productEditForm = useForm({
        name: "",
        category: "",
        material: "",
        description: "",
        price: "",
        is_active: true,
    });
    const settingsForm = useForm({
        commission_rate_percent: settings.commission_rate_percent ?? 5,
        platform_bank_info: settings.platform_bank_info ?? "",
    });

    const maxTrendGmv = useMemo(() => {
        const vals = dailyTrend.map((d) => Number(d.gmv || 0));
        return Math.max(...vals, 1);
    }, [dailyTrend]);

    const disputedOrdersCount = useMemo(
        () => orders.filter((o) => o.status === "disputed").length,
        [orders],
    );

    const completionRatio = useMemo(() => {
        const completed = Number(stats.completed_orders_count || 0);
        const inProgress = Number(stats.in_progress_orders_count || 0);
        const total = completed + inProgress;
        if (total === 0) return 100;
        return Math.round((completed / total) * 100);
    }, [stats]);

    const chartPoints = useMemo(() => {
        if (!dailyTrend.length) return [];
        const width = 560;
        const height = 150;
        const padX = 24;
        const padY = 20;
        const usableW = width - padX * 2;
        const usableH = height - padY * 2;

        return dailyTrend.map((d, i) => {
            const x =
                padX +
                (dailyTrend.length > 1
                    ? (i / (dailyTrend.length - 1)) * usableW
                    : usableW / 2);
            const ratio = Number(d.gmv || 0) / maxTrendGmv;
            const y = padY + usableH - ratio * usableH;
            return { x, y, label: d.date_label, gmv: d.gmv, orders: d.orders };
        });
    }, [dailyTrend, maxTrendGmv]);

    const svgLinePath = useMemo(() => {
        if (chartPoints.length === 0) return "";
        return chartPoints
            .map(
                (p, idx) =>
                    `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`,
            )
            .join(" ");
    }, [chartPoints]);

    const svgAreaPath = useMemo(() => {
        if (chartPoints.length === 0) return "";
        const first = chartPoints[0];
        const last = chartPoints[chartPoints.length - 1];
        return `${svgLinePath} L ${last.x.toFixed(1)} 150 L ${first.x.toFixed(1)} 150 Z`;
    }, [chartPoints, svgLinePath]);

    const filteredOrders = useMemo(() => {
        return orders.filter((order) => {
            const matchesStatus =
                orderFilter === "all" ||
                (orderFilter === "unpaid" &&
                    order.status === "pending_payment") ||
                (orderFilter === "in_progress" &&
                    ["processing", "shipped", "delivered"].includes(
                        order.status,
                    )) ||
                (orderFilter === "disputed" && order.status === "disputed") ||
                (orderFilter === "completed" && order.status === "completed") ||
                (orderFilter === "cancelled" && order.status === "cancelled");

            const q = searchQuery.trim().toLowerCase();
            return (
                matchesStatus &&
                (q === "" ||
                    (order.order_code || "").toLowerCase().includes(q) ||
                    (order.buyer?.name || "").toLowerCase().includes(q) ||
                    (order.product?.name || "").toLowerCase().includes(q) ||
                    (order.product?.shop?.name || "").toLowerCase().includes(q))
            );
        });
    }, [orders, orderFilter, searchQuery]);

    const filteredShops = useMemo(() => {
        return shops.filter((shop) => {
            const matchesStatus =
                shopFilter === "all" ||
                (shopFilter === "pending" && !shop.is_verified) ||
                (shopFilter === "verified" && shop.is_verified);

            const q = searchQuery.trim().toLowerCase();
            return (
                matchesStatus &&
                (q === "" ||
                    (shop.name || "").toLowerCase().includes(q) ||
                    (shop.city_name || "").toLowerCase().includes(q) ||
                    (shop.user?.name || "").toLowerCase().includes(q))
            );
        });
    }, [shops, shopFilter, searchQuery]);

    const filteredLedger = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return merchantLedger;
        return merchantLedger.filter(
            (m) =>
                (m.shop_name || "").toLowerCase().includes(q) ||
                (m.owner_name || "").toLowerCase().includes(q),
        );
    }, [merchantLedger, searchQuery]);

    const filteredProducts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return products;
        return products.filter(
            (p) =>
                (p.name || "").toLowerCase().includes(q) ||
                (p.category || "").toLowerCase().includes(q) ||
                (p.shop?.name || "").toLowerCase().includes(q),
        );
    }, [products, searchQuery]);

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return users;
        return users.filter(
            (u) =>
                (u.name || "").toLowerCase().includes(q) ||
                (u.email || "").toLowerCase().includes(q) ||
                (u.role || "").toLowerCase().includes(q),
        );
    }, [users, searchQuery]);

    const NAV_ITEMS = [
        { key: "overview", label: "Executive Studio", icon: LayoutGrid },
        ...(isSuperAdmin
            ? [
                  {
                      key: "orders",
                      label: "Pesanan",
                      icon: ShoppingBag,
                      badge:
                          Number(stats.unpaid_orders_count || 0) +
                          disputedOrdersCount,
                  },
                  {
                      key: "finance",
                      label: "Komisi Platform",
                      icon: Wallet,
                      badge: Number(stats.commission_due_orders_count || 0),
                  },
              ]
            : []),
        {
            key: "shops",
            label: "Kurasi Butik",
            icon: Store,
            badge: Number(stats.pending_shops || 0),
        },
        { key: "moderation", label: "Moderasi", icon: ShieldAlert },
        { key: "users", label: "Direktori Akun", icon: Users },
        ...(isSuperAdmin
            ? [
                  {
                      key: "staff",
                      label: "Tim Admin",
                      icon: UserPlus,
                      superOnly: true,
                  },
                  {
                      key: "audit",
                      label: "Audit Trail",
                      icon: History,
                      superOnly: true,
                  },
                  {
                      key: "settings",
                      label: "Kebijakan",
                      icon: Sliders,
                      superOnly: true,
                  },
              ]
            : []),
    ];

    const handleVerifyShop = (id) =>
        router.patch(
            route("admin.shops.verify", id),
            {},
            { preserveScroll: true },
        );
    const handleRevokeShop = (id) =>
        router.patch(
            route("admin.shops.revoke", id),
            {},
            { preserveScroll: true },
        );
    const handleMarkCommissionPaid = (id) => {
        if (
            !confirm(
                "Konfirmasi komisi butik ini telah dilunasi ke Nusaluxe di luar platform?",
            )
        )
            return;
        router.patch(
            route("admin.orders.commission_paid", id),
            {},
            { preserveScroll: true },
        );
    };
    const handleForceComplete = (id) => {
        if (
            !confirm(
                "Tandai pesanan ini selesai? Komisi platform akan dicatat sebagai tagihan butik kepada Nusaluxe.",
            )
        )
            return;
        router.patch(
            route("admin.orders.force_complete", id),
            {},
            { preserveScroll: true },
        );
    };
    const handleCancelOrder = (id) => {
        if (
            !confirm(
                "Batalkan pesanan ini? Penyelesaian pembayaran langsung tetap menjadi urusan pembeli dan butik.",
            )
        )
            return;
        router.patch(
            route("admin.orders.cancel", id),
            {},
            { preserveScroll: true },
        );
    };
    const handleResolveRefund = (id) => {
        if (
            !confirm(
                "Putuskan sengketa untuk pembeli? Jika perlu pengembalian, para pihak menyelesaikannya langsung.",
            )
        )
            return;
        router.patch(
            route("admin.orders.resolve_refund", id),
            {},
            { preserveScroll: true },
        );
    };
    const handleResolveRelease = (id) => {
        if (
            !confirm(
                "Putuskan sengketa selesai dan catat tagihan komisi kepada butik?",
            )
        )
            return;
        router.patch(
            route("admin.orders.resolve_release", id),
            {},
            { preserveScroll: true },
        );
    };

    // Toggle Aktifkan / Nonaktifkan Produk
    const handleToggleProductStatus = (product) => {
        const actionLabel = product.is_active
            ? "Nonaktifkan"
            : "Aktifkan kembali";
        if (!confirm(`${actionLabel} produk "${product.name}" di katalog?`))
            return;
        router.delete(route("admin.products.destroy", product.id), {
            preserveScroll: true,
        });
    };

    const handleCreateStaff = (e) => {
        e.preventDefault();
        staffForm.post(route("admin.staff.store"), {
            preserveScroll: true,
            onSuccess: () => staffForm.reset(),
        });
    };
    const handleUpdateUser = (e) => {
        e.preventDefault();
        userEditForm.patch(route("admin.users.update", editingUserId), {
            preserveScroll: true,
            onSuccess: () => setEditingUserId(null),
        });
    };
    const beginEditUser = (account) => {
        setEditingUserId(account.id);
        userEditForm.setData({
            name: account.name || "",
            email: account.email || "",
            phone: account.phone || "",
        });
    };

    // Toggle Aktifkan / Nonaktifkan Akun Tanpa Menghapus
    const handleToggleUserStatus = (account) => {
        const isActive = account.is_active !== false;
        const msg = isActive
            ? `Nonaktifkan sementara akun ${account.email}? Akun dapat diaktifkan kembali kapan saja.`
            : `Aktifkan kembali akun ${account.email} beserta butik/produknya?`;
        if (!confirm(msg)) return;
        router.delete(route("admin.users.destroy", account.id), {
            preserveScroll: true,
        });
    };

    const handleUpdateStaff = (e) => {
        e.preventDefault();
        staffEditForm.patch(route("admin.staff.update", editingStaffId), {
            preserveScroll: true,
            onSuccess: () => setEditingStaffId(null),
        });
    };
    const handleUpdateShop = (e) => {
        e.preventDefault();
        shopEditForm.patch(route("admin.shops.update", editingShopId), {
            preserveScroll: true,
            onSuccess: () => setEditingShopId(null),
        });
    };
    const beginEditShop = (shop) => {
        setEditingShopId(shop.id);
        shopEditForm.setData({
            name: shop.name || "",
            specialty: shop.specialty || "designer",
            city_name: shop.city_name || "",
            description: shop.description || "",
            portfolio_url: shop.portfolio_url || "",
        });
    };
    const handleUpdateProduct = (e) => {
        e.preventDefault();
        productEditForm.patch(
            route("admin.products.update", editingProductId),
            {
                preserveScroll: true,
                onSuccess: () => setEditingProductId(null),
            },
        );
    };
    const beginEditProduct = (product) => {
        setEditingProductId(product.id);
        productEditForm.setData({
            name: product.name || "",
            category: product.category || "",
            material: product.material || "",
            description: product.description || "",
            price: product.price || "",
            is_active: Boolean(product.is_active),
        });
    };
    const beginEditStaff = (staff) => {
        setEditingStaffId(staff.id);
        staffEditForm.setData({
            name: staff.name || "",
            email: staff.email || "",
            password: "",
        });
    };
    const handleToggleStaffStatus = (staff) => {
        const isActive = staff.is_active !== false;
        const msg = isActive
            ? `Nonaktifkan sementara akses staf admin (${staff.email})?`
            : `Aktifkan kembali akses staf admin (${staff.email})?`;
        if (!confirm(msg)) return;
        router.delete(route("admin.staff.destroy", staff.id), {
            preserveScroll: true,
        });
    };
    const handleSaveSettings = (e) => {
        e.preventDefault();
        settingsForm.patch(route("admin.settings.update"), {
            preserveScroll: true,
        });
    };

    const ringRadius = 30;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const ringOffset =
        ringCircumference - (completionRatio / 100) * ringCircumference;

    return (
        <>
            <Head
                title={`${isSuperAdmin ? "Super Admin" : "Admin"} Executive Studio — Nusaluxe`}
            />

            <div
                style={{
                    fontFamily:
                        "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
                }}
                className="admin-light relative min-h-screen bg-[#F4EFE7] text-[#27231F] selection:bg-[#E5C890] selection:text-[#0D0C0B] overflow-x-clip pb-24"
            >
                {/* Header and navigation */}
                <header className="sticky top-0 z-40 px-4 sm:px-8 pt-4">
                    <div className="admin-topbar max-w-[1440px] mx-auto rounded-[28px] px-5 sm:px-7 py-3.5 flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E6E0D6] shadow-xs">
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-3">
                                <span className="w-10 h-10 rounded-2xl bg-[#EFE3CD] text-[#795A2A] flex items-center justify-center">
                                    <Gem className="w-4 h-4 stroke-[2.4]" />
                                </span>
                                <span
                                    style={{
                                        fontFamily: "'Oswald', sans-serif",
                                    }}
                                    className="text-2xl sm:text-[26px] tracking-[0.16em] font-bold uppercase text-[#211F1B]"
                                >
                                    NUSALUXE
                                </span>
                            </div>

                            <span className="hidden sm:inline-block h-5 w-px bg-[#E6E0D6]" />

                            <div
                                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${
                                    isSuperAdmin
                                        ? "bg-[#F3EBDD] text-[#795A2A] border border-[#E5D7BE]"
                                        : "bg-[#F5F2ED] text-[#625C53] border border-[#E6E0D6]"
                                }`}
                            >
                                {isSuperAdmin ? (
                                    <Crown className="w-3 h-3 text-[#9A7638]" />
                                ) : (
                                    <ShieldCheck className="w-3 h-3 text-[#B89352]" />
                                )}
                                <span>
                                    {isSuperAdmin
                                        ? "Super Admin"
                                        : "Admin Kurasi"}
                                </span>
                            </div>
                        </div>

                        <div className="relative flex-1 max-w-md order-3 lg:order-2 w-full lg:w-auto">
                            <Search className="w-4 h-4 text-[#B89352] absolute left-4 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari kode transaksi, mitra butik, produk, atau akun..."
                                className="w-full rounded-full bg-[#FAF8F5] border border-[#E6E0D6] pl-10 pr-4 py-2.5 text-xs text-[#27231F] placeholder-[#8A847B] focus:bg-white focus:border-[#B89352]/60 focus:ring-2 focus:ring-[#B89352]/10 focus:outline-none transition-all"
                            />
                        </div>

                        <div className="flex items-center gap-3.5 order-2 lg:order-3">
                            <div className="hidden md:block text-right">
                                <p className="text-xs font-bold text-[#211F1B] leading-tight">
                                    {user?.name}
                                </p>
                                <p className="text-[10px] text-[#8C682F]">
                                    {user?.email}
                                </p>
                            </div>
                            <Link
                                href={route("admin.logout")}
                                method="post"
                                as="button"
                                className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-[#282520] text-[#27231F] hover:text-[#F8F5EF] border border-[#E6E0D6] hover:border-[#282520] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] transition-all"
                            >
                                <LogOut className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Keluar</span>
                            </Link>
                        </div>
                    </div>

                    {/* FLOATING NAVIGATION PILL BAR */}
                    <div className="max-w-[1440px] mx-auto mt-3">
                        <nav className="admin-navigation flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-full bg-white border border-[#E6E0D6] p-1.5 shadow-2xs">
                            {NAV_ITEMS.map((item) => {
                                const Icon = item.icon;
                                const isActive = activeMenu === item.key;
                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        onClick={() => setActiveMenu(item.key)}
                                        className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                                            isActive
                                                ? "bg-[#211F1B] text-white font-bold"
                                                : "text-[#6E6962] hover:text-[#211F1B]"
                                        }`}
                                    >
                                        <Icon
                                            className={`w-3.5 h-3.5 ${
                                                isActive
                                                    ? "text-[#E5C890]"
                                                    : item.superOnly
                                                      ? "text-[#9A7638]"
                                                      : "text-[#918A80]"
                                            }`}
                                        />
                                        <span>{item.label}</span>
                                        {item.badge > 0 && (
                                            <span
                                                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                                                    isActive
                                                        ? "bg-[#EADCC2] text-[#5A4526]"
                                                        : "bg-[#F3EBDD] text-[#795A2A]"
                                                }`}
                                            >
                                                {item.badge}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </nav>
                    </div>
                </header>

                {/* =================================================================
                    MAIN BENTO STUDIO WORKSPACE
                   ================================================================= */}
                <main className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 pt-7 space-y-7">
                    {flash?.success && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="rounded-2xl bg-white border border-[#E6E0D6] px-5 py-3.5 text-xs font-semibold text-[#27231F] shadow-sm flex items-center gap-3"
                        >
                            <span className="w-7 h-7 rounded-full bg-[#EFE3CD] text-[#795A2A] flex items-center justify-center shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                            </span>
                            <span>{flash.success}</span>
                        </motion.div>
                    )}

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeMenu}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.28 }}
                            className="space-y-7"
                        >
                            {/* =====================================================
                                1. EXECUTIVE STUDIO OVERVIEW
                               ===================================================== */}
                            {activeMenu === "overview" &&
                                (isSuperAdmin ? (
                                    <>
                                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                            {/* Kiri (7 kolom): Atelier Command Hero */}
                                            <div className="admin-hero-card lg:col-span-7 relative overflow-hidden rounded-[34px] bg-white border border-[#E6E0D6] p-7 sm:p-9 flex flex-col justify-between">
                                                <div className="relative z-10 space-y-4 max-w-xl">
                                                    <div className="inline-flex items-center gap-2 rounded-full bg-[#F4EFE7] border border-[#E6E0D6] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#795A2A]">
                                                        <span>
                                                            Ringkasan Super
                                                            Admin
                                                        </span>
                                                    </div>

                                                    <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[1.12] text-[#211F1B]">
                                                        Kendali Nusaluxe
                                                    </h1>

                                                    <p className="text-xs sm:text-sm text-[#6E6962] leading-relaxed">
                                                        Komisi{" "}
                                                        <span className="inline-block rounded-full bg-[#EFE3CD] text-[#6F5125] px-2.5 py-0.5 text-[11px] font-bold">
                                                            {
                                                                stats.commission_rate_percent
                                                            }
                                                            %
                                                        </span>{" "}
                                                        otomatis tercatat dari
                                                        setiap barang yang
                                                        terjual di platform.
                                                    </p>
                                                </div>

                                                <div className="relative z-10 mt-8 pt-5 border-t border-[#E6E0D6] flex flex-wrap items-center justify-between gap-4">
                                                    <div>
                                                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8C682F]">
                                                            Rekening pelunasan
                                                            komisi
                                                        </p>
                                                        <p className="text-xs font-semibold text-[#413D37] mt-1">
                                                            {
                                                                settings.platform_bank_info
                                                            }
                                                        </p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setActiveMenu(
                                                                "orders",
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-2 rounded-full bg-[#282520] text-[#F8F5EF] hover:bg-[#443B2B] px-5 py-2.5 text-xs font-semibold tracking-wide transition-colors"
                                                    >
                                                        <span>
                                                            Kelola Transaksi
                                                        </span>
                                                        <ArrowUpRight className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Kanan (5 kolom): Komisi Platform 5% Sinkron dengan Penjualan */}
                                            <div className="admin-commission-card lg:col-span-5 relative overflow-hidden rounded-[34px] bg-[#EFE3CD] border border-[#DFCCA8] p-7 sm:p-9 flex flex-col justify-between">
                                                <div className="relative z-10 flex items-start justify-between gap-4">
                                                    <div>
                                                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6F5A39]">
                                                            Total Pendapatan
                                                            Komisi (
                                                            {
                                                                stats.commission_rate_percent
                                                            }
                                                            % Terjual)
                                                        </span>
                                                        <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#211F1B] mt-2">
                                                            Rp{" "}
                                                            {Number(
                                                                stats.total_expected_commission ||
                                                                    0,
                                                            ).toLocaleString(
                                                                "id-ID",
                                                            )}
                                                        </p>
                                                        <p className="text-[11px] font-semibold text-[#6F5A39] mt-1">
                                                            Sudah Dilunasi: Rp{" "}
                                                            {Number(
                                                                stats.realized_commission ||
                                                                    0,
                                                            ).toLocaleString(
                                                                "id-ID",
                                                            )}
                                                        </p>
                                                    </div>
                                                    <span className="w-12 h-12 rounded-2xl bg-white/70 text-[#8C682F] flex items-center justify-center">
                                                        <Crown className="w-5 h-5" />
                                                    </span>
                                                </div>

                                                <div className="relative z-10 grid grid-cols-2 gap-3.5 mt-8 pt-6 border-t border-[#D8C8AA]">
                                                    <div className="rounded-2xl bg-white/75 p-3.5">
                                                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6F5A39]">
                                                            Total Penjualan
                                                            Produk
                                                        </p>
                                                        <p className="text-sm sm:text-base font-semibold text-[#211F1B] mt-1">
                                                            Rp{" "}
                                                            {Number(
                                                                stats.net_product_sales ||
                                                                    0,
                                                            ).toLocaleString(
                                                                "id-ID",
                                                            )}
                                                        </p>
                                                    </div>
                                                    <div className="rounded-2xl bg-[#282520] text-[#F4E9D7] p-3.5">
                                                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#E9D7B5]">
                                                            Tagihan Komisi Aktif
                                                        </p>
                                                        <p className="text-sm sm:text-base font-semibold text-[#F4E9D7] mt-1">
                                                            Rp{" "}
                                                            {Number(
                                                                stats.pending_commission ||
                                                                    0,
                                                            ).toLocaleString(
                                                                "id-ID",
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* BARIS 2 BENTO: 4 KPI CARDS */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                                            {[
                                                {
                                                    title: "Menunggu Konfirmasi Butik",
                                                    value:
                                                        stats.unpaid_orders_count ||
                                                        0,
                                                    sub: "Pembayaran dikonfirmasi butik",
                                                    icon: ShoppingBag,
                                                    action: () => {
                                                        setActiveMenu("orders");
                                                        setOrderFilter(
                                                            "unpaid",
                                                        );
                                                    },
                                                },
                                                {
                                                    title: "Pesanan Berjalan",
                                                    value: `Rp ${Number(stats.in_progress_order_value || 0).toLocaleString("id-ID")}`,
                                                    sub: `${stats.in_progress_orders_count || 0} pesanan terjual aktif`,
                                                    icon: Activity,
                                                    action: () => {
                                                        setActiveMenu("orders");
                                                        setOrderFilter(
                                                            "in_progress",
                                                        );
                                                    },
                                                },
                                                {
                                                    title: "Kurasi Butik Baru",
                                                    value:
                                                        stats.pending_shops ||
                                                        0,
                                                    sub: `${stats.verified_shops || 0} butik aktif`,
                                                    icon: Store,
                                                    action: () => {
                                                        setActiveMenu("shops");
                                                        setShopFilter(
                                                            "pending",
                                                        );
                                                    },
                                                },
                                                {
                                                    title: "Tagihan Komisi 5%",
                                                    value: `Rp ${Number(stats.pending_commission || 0).toLocaleString("id-ID")}`,
                                                    sub: `${stats.commission_due_orders_count || 0} transaksi belum dilunasi`,
                                                    icon: Wallet,
                                                    action: () =>
                                                        setActiveMenu(
                                                            "finance",
                                                        ),
                                                },
                                            ].map((card, i) => {
                                                const Icon = card.icon;

                                                return (
                                                    <button
                                                        key={i}
                                                        type="button"
                                                        onClick={card.action}
                                                        className="admin-stat-card group rounded-[28px] bg-white border border-[#E6E0D6] p-5 text-left transition hover:-translate-y-0.5 hover:border-[#D9C8AA]"
                                                    >
                                                        <div className="flex items-start justify-between gap-3">
                                                            <div>
                                                                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#777066]">
                                                                    {card.title}
                                                                </span>
                                                                <p className="mt-2 text-2xl font-semibold tracking-tight text-[#27231F]">
                                                                    {card.value}
                                                                </p>
                                                            </div>
                                                            <span className="admin-kpi-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3EBDD] text-[#795A2A]">
                                                                <Icon className="h-4 w-4" />
                                                            </span>
                                                        </div>
                                                        <p className="mt-3 text-[11px] text-[#777066]">
                                                            {card.sub}
                                                        </p>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {/* BARIS 3 BENTO: CHART + FEED TRANSAKSI */}
                                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                            <div className="lg:col-span-7 rounded-[32px] bg-white border border-[#E6E0D6] p-7 flex flex-col justify-between">
                                                <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                                                    <div>
                                                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C682F]">
                                                            Ringkasan
                                                        </span>
                                                        <h2 className="text-lg font-bold text-[#211F1B] mt-0.5">
                                                            Penjualan 7 Hari
                                                        </h2>
                                                    </div>

                                                    <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F5] border border-[#E6E0D6] px-4 py-2">
                                                        <svg
                                                            className="w-11 h-11 -rotate-90"
                                                            viewBox="0 0 72 72"
                                                        >
                                                            <circle
                                                                cx="36"
                                                                cy="36"
                                                                r={ringRadius}
                                                                fill="transparent"
                                                                stroke="#E6E0D6"
                                                                strokeWidth="6"
                                                            />
                                                            <circle
                                                                cx="36"
                                                                cy="36"
                                                                r={ringRadius}
                                                                fill="transparent"
                                                                stroke="#9A7638"
                                                                strokeWidth="6"
                                                                strokeDasharray={
                                                                    ringCircumference
                                                                }
                                                                strokeDashoffset={
                                                                    ringOffset
                                                                }
                                                                strokeLinecap="round"
                                                            />
                                                        </svg>
                                                        <div>
                                                            <p className="text-sm font-bold text-[#9A7638]">
                                                                {
                                                                    completionRatio
                                                                }
                                                                %
                                                            </p>
                                                            <p className="text-[10px] text-[#777066] uppercase tracking-wider">
                                                                Pesanan Selesai
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="w-full pt-2">
                                                    <svg
                                                        viewBox="0 0 560 175"
                                                        className="w-full h-48 overflow-visible"
                                                    >
                                                        <defs>
                                                            <linearGradient
                                                                id="goldAreaGrad"
                                                                x1="0"
                                                                y1="0"
                                                                x2="0"
                                                                y2="1"
                                                            >
                                                                <stop
                                                                    offset="0%"
                                                                    stopColor="#B89352"
                                                                    stopOpacity="0.35"
                                                                />
                                                                <stop
                                                                    offset="100%"
                                                                    stopColor="#B89352"
                                                                    stopOpacity="0.0"
                                                                />
                                                            </linearGradient>
                                                        </defs>

                                                        {[30, 75, 120].map(
                                                            (yPos) => (
                                                                <line
                                                                    key={yPos}
                                                                    x1="20"
                                                                    y1={yPos}
                                                                    x2="540"
                                                                    y2={yPos}
                                                                    stroke="#EFE9DE"
                                                                    strokeDasharray="4 4"
                                                                />
                                                            ),
                                                        )}

                                                        {svgAreaPath && (
                                                            <path
                                                                d={svgAreaPath}
                                                                fill="url(#goldAreaGrad)"
                                                            />
                                                        )}
                                                        {svgLinePath && (
                                                            <path
                                                                d={svgLinePath}
                                                                fill="none"
                                                                stroke="#9A7638"
                                                                strokeWidth="3"
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                            />
                                                        )}

                                                        {chartPoints.map(
                                                            (pt, idx) => (
                                                                <g key={idx}>
                                                                    <circle
                                                                        cx={
                                                                            pt.x
                                                                        }
                                                                        cy={
                                                                            pt.y
                                                                        }
                                                                        r="4.5"
                                                                        fill="#FFFFFF"
                                                                        stroke="#9A7638"
                                                                        strokeWidth="2.5"
                                                                    />
                                                                    <text
                                                                        x={pt.x}
                                                                        y="168"
                                                                        textAnchor="middle"
                                                                        fill="#777066"
                                                                        fontSize="10"
                                                                        fontWeight="600"
                                                                    >
                                                                        {
                                                                            pt.label
                                                                        }
                                                                    </text>
                                                                </g>
                                                            ),
                                                        )}
                                                    </svg>
                                                </div>
                                            </div>

                                            <div className="lg:col-span-5 rounded-[32px] bg-white border border-[#E6E0D6] p-7 flex flex-col justify-between">
                                                <div className="flex items-center justify-between mb-4">
                                                    <div>
                                                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C682F]">
                                                            Transaksi
                                                        </span>
                                                        <h2 className="text-lg font-bold text-[#211F1B] mt-0.5">
                                                            Transaksi Terbaru
                                                        </h2>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setActiveMenu(
                                                                "orders",
                                                            )
                                                        }
                                                        className="rounded-full bg-[#F3EBDD] hover:bg-[#211F1B] text-[#795A2A] hover:text-white px-3.5 py-1.5 text-xs font-bold flex items-center gap-1 transition-colors"
                                                    >
                                                        <span>Semua</span>
                                                        <ChevronRight className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>

                                                <div className="space-y-3">
                                                    {orders
                                                        .slice(0, 4)
                                                        .map((ord) => {
                                                            const st =
                                                                STATUS_STYLE[
                                                                    ord.status
                                                                ] ||
                                                                STATUS_STYLE.pending_payment;
                                                            return (
                                                                <div
                                                                    key={ord.id}
                                                                    className="rounded-2xl bg-[#FAF8F5] hover:bg-[#F3EBDD]/50 border border-[#E6E0D6] p-3.5 flex items-center justify-between gap-3 transition-colors"
                                                                >
                                                                    <div className="min-w-0">
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="text-[11px] font-bold text-[#9A7638]">
                                                                                {
                                                                                    ord.order_code
                                                                                }
                                                                            </span>
                                                                            <span
                                                                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[9px] font-bold ${st.pill}`}
                                                                            >
                                                                                <span
                                                                                    className={`w-1.5 h-1.5 rounded-full ${st.dot}`}
                                                                                />
                                                                                {
                                                                                    st.label
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                        <p className="text-xs font-semibold text-[#211F1B] truncate mt-1">
                                                                            {
                                                                                ord
                                                                                    .product
                                                                                    ?.name
                                                                            }
                                                                        </p>
                                                                    </div>
                                                                    <div className="text-right shrink-0">
                                                                        <p className="text-xs font-bold text-[#211F1B]">
                                                                            Rp{" "}
                                                                            {Number(
                                                                                ord
                                                                                    .finance
                                                                                    ?.order_total ||
                                                                                    0,
                                                                            ).toLocaleString(
                                                                                "id-ID",
                                                                            )}
                                                                        </p>
                                                                        <p className="text-[10px] font-semibold text-[#9A7638]">
                                                                            Komisi
                                                                            5%:
                                                                            Rp{" "}
                                                                            {Number(
                                                                                ord
                                                                                    .finance
                                                                                    ?.platform_fee ||
                                                                                    0,
                                                                            ).toLocaleString(
                                                                                "id-ID",
                                                                            )}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    {orders.length === 0 && (
                                                        <p className="text-xs text-[#777066] py-10 text-center">
                                                            Belum ada aktivitas
                                                            pesanan masuk.
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <section className="space-y-6">
                                        <div className="admin-hero-card flex items-center justify-between gap-6 rounded-[32px] bg-white border border-[#E6E0D6] p-7 sm:p-9">
                                            <div>
                                                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8C682F]">
                                                    Administrasi
                                                </span>
                                                <h1 className="mt-2 text-3xl font-semibold text-[#211F1B]">
                                                    Ruang kerja Nusaluxe
                                                </h1>
                                                <p className="mt-2 text-sm text-[#6E6962]">
                                                    Kurasi butik, produk, dan
                                                    akun pengguna.
                                                </p>
                                            </div>
                                            <span className="admin-kpi-icon hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#F3EBDD] text-[#795A2A] sm:flex">
                                                <ShieldCheck className="h-7 w-7" />
                                            </span>
                                        </div>
                                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                            {[
                                                {
                                                    label: "Pengajuan butik",
                                                    value:
                                                        stats.pending_shops ||
                                                        0,
                                                    icon: Store,
                                                    action: () => {
                                                        setActiveMenu("shops");
                                                        setShopFilter(
                                                            "pending",
                                                        );
                                                    },
                                                },
                                                {
                                                    label: "Butik terverifikasi",
                                                    value:
                                                        stats.verified_shops ||
                                                        0,
                                                    icon: ShieldCheck,
                                                    action: () => {
                                                        setActiveMenu("shops");
                                                        setShopFilter(
                                                            "verified",
                                                        );
                                                    },
                                                },
                                                {
                                                    label: "Produk terdaftar",
                                                    value:
                                                        stats.total_products ||
                                                        0,
                                                    icon: ShoppingBag,
                                                    action: () =>
                                                        setActiveMenu(
                                                            "moderation",
                                                        ),
                                                },
                                                {
                                                    label: "Akun pengguna",
                                                    value:
                                                        stats.total_users || 0,
                                                    icon: Users,
                                                    action: () =>
                                                        setActiveMenu("users"),
                                                },
                                            ].map((card) => {
                                                const Icon = card.icon;

                                                return (
                                                    <button
                                                        key={card.label}
                                                        type="button"
                                                        onClick={card.action}
                                                        className="admin-stat-card flex items-center justify-between gap-4 rounded-2xl bg-white border border-[#E6E0D6] p-5 text-left transition hover:-translate-y-0.5 hover:border-[#D9C8AA]"
                                                    >
                                                        <span>
                                                            <span className="text-xs font-semibold text-[#6E6962]">
                                                                {card.label}
                                                            </span>
                                                            <span className="mt-2 block text-3xl font-semibold text-[#211F1B]">
                                                                {card.value}
                                                            </span>
                                                        </span>
                                                        <span className="admin-kpi-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F3EBDD] text-[#795A2A]">
                                                            <Icon className="h-5 w-5" />
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </section>
                                ))}

                            {/* =====================================================
                                2. PESANAN & REKBER
                               ===================================================== */}
                            {activeMenu === "orders" && (
                                <section className="space-y-5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {[
                                            {
                                                key: "all",
                                                label: `Semua (${orders.length})`,
                                            },
                                            {
                                                key: "unpaid",
                                                label: `Menunggu Butik (${stats.unpaid_orders_count || 0})`,
                                            },
                                            {
                                                key: "in_progress",
                                                label: `Berjalan (${stats.in_progress_orders_count || 0})`,
                                            },
                                            {
                                                key: "disputed",
                                                label: `Sengketa (${disputedOrdersCount})`,
                                            },
                                            {
                                                key: "completed",
                                                label: `Selesai (${stats.completed_orders_count || 0})`,
                                            },
                                            {
                                                key: "cancelled",
                                                label: `Dibatalkan (${stats.cancelled_orders_count || 0})`,
                                            },
                                        ].map((tab) => (
                                            <button
                                                key={tab.key}
                                                type="button"
                                                onClick={() =>
                                                    setOrderFilter(tab.key)
                                                }
                                                className={`rounded-full px-4 py-2 text-xs font-semibold border transition-all ${
                                                    orderFilter === tab.key
                                                        ? "bg-[#211F1B] border-[#211F1B] text-white font-bold"
                                                        : "bg-white border-[#E6E0D6] text-[#5C5751] hover:border-[#211F1B]"
                                                }`}
                                            >
                                                {tab.label}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="grid grid-cols-1 gap-4">
                                        {filteredOrders.length === 0 ? (
                                            <div className="rounded-3xl bg-white border border-[#E6E0D6] p-12 text-center text-xs text-[#777066]">
                                                Tidak ada transaksi pada filter
                                                ini.
                                            </div>
                                        ) : (
                                            filteredOrders.map((order) => {
                                                const st =
                                                    STATUS_STYLE[
                                                        order.status
                                                    ] ||
                                                    STATUS_STYLE.pending_payment;
                                                return (
                                                    <div
                                                        key={order.id}
                                                        className="rounded-[28px] bg-white border border-[#E6E0D6] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                                                    >
                                                        <div className="space-y-1.5 max-w-xl">
                                                            <div className="flex flex-wrap items-center gap-2.5">
                                                                <span className="text-xs font-bold tracking-wider text-[#9A7638]">
                                                                    {
                                                                        order.order_code
                                                                    }
                                                                </span>
                                                                <span
                                                                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[10px] font-bold ${st.pill}`}
                                                                >
                                                                    <span
                                                                        className={`w-1.5 h-1.5 rounded-full ${st.dot}`}
                                                                    />
                                                                    {st.label}
                                                                </span>
                                                            </div>
                                                            <h3 className="text-base font-bold text-[#211F1B]">
                                                                {
                                                                    order
                                                                        .product
                                                                        ?.name
                                                                }{" "}
                                                                <span className="text-xs font-normal text-[#777066]">
                                                                    (x
                                                                    {order.quantity ||
                                                                        1}{" "}
                                                                    • Size{" "}
                                                                    {order.standard_size ||
                                                                        "M"}
                                                                    )
                                                                </span>
                                                            </h3>
                                                            <p className="text-xs text-[#6E6962]">
                                                                Pembeli:{" "}
                                                                <strong className="text-[#211F1B]">
                                                                    {order.buyer
                                                                        ?.name ||
                                                                        "-"}
                                                                </strong>{" "}
                                                                • Butik:{" "}
                                                                <strong className="text-[#211F1B]">
                                                                    {order
                                                                        .product
                                                                        ?.shop
                                                                        ?.name ||
                                                                        "-"}
                                                                </strong>{" "}
                                                                •{" "}
                                                                {
                                                                    order.shipping_courier
                                                                }
                                                            </p>
                                                            {order.dispute_reason && (
                                                                <p className="mt-2 rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs text-rose-800">
                                                                    <strong>
                                                                        Keluhan
                                                                        Pembeli:
                                                                    </strong>{" "}
                                                                    {
                                                                        order.dispute_reason
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>

                                                        <div className="rounded-2xl bg-[#FAF8F5] border border-[#E6E0D6] px-4 py-3 text-xs space-y-1 shrink-0">
                                                            <p className="font-bold text-[#211F1B]">
                                                                Total: Rp{" "}
                                                                {Number(
                                                                    order
                                                                        .finance
                                                                        ?.order_total ||
                                                                        0,
                                                                ).toLocaleString(
                                                                    "id-ID",
                                                                )}
                                                            </p>
                                                            <p className="text-[#9A7638] font-semibold">
                                                                Komisi Platform
                                                                (
                                                                {
                                                                    stats.commission_rate_percent
                                                                }
                                                                %): Rp{" "}
                                                                {Number(
                                                                    order
                                                                        .finance
                                                                        ?.platform_fee ||
                                                                        0,
                                                                ).toLocaleString(
                                                                    "id-ID",
                                                                )}
                                                            </p>
                                                            <p className="text-emerald-700 font-semibold">
                                                                Hak Butik: Rp{" "}
                                                                {Number(
                                                                    order
                                                                        .finance
                                                                        ?.merchant_share ||
                                                                        0,
                                                                ).toLocaleString(
                                                                    "id-ID",
                                                                )}
                                                            </p>
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                                                            {[
                                                                "pending_payment",
                                                                "processing",
                                                                "shipped",
                                                                "delivered",
                                                            ].includes(
                                                                order.status,
                                                            ) && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleForceComplete(
                                                                            order.id,
                                                                        )
                                                                    }
                                                                    className="rounded-full bg-emerald-600 text-white hover:bg-emerald-700 px-5 py-2.5 text-xs font-bold transition-colors"
                                                                >
                                                                    Tandai
                                                                    Selesai
                                                                </button>
                                                            )}
                                                            {order.status !==
                                                                "cancelled" &&
                                                                order.finance
                                                                    ?.commission_status !==
                                                                    "paid" && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            handleMarkCommissionPaid(
                                                                                order.id,
                                                                            )
                                                                        }
                                                                        className="rounded-full bg-[#211F1B] text-[#E5C890] hover:bg-[#9A7638] hover:text-white px-5 py-2.5 text-xs font-bold transition-all"
                                                                    >
                                                                        Catat
                                                                        Komisi
                                                                        Lunas
                                                                    </button>
                                                                )}
                                                            {order.status ===
                                                                "disputed" && (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            handleResolveRefund(
                                                                                order.id,
                                                                            )
                                                                        }
                                                                        className="rounded-full bg-rose-600 text-white px-4 py-2 text-xs font-bold"
                                                                    >
                                                                        Refund
                                                                        Pembeli
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            handleResolveRelease(
                                                                                order.id,
                                                                            )
                                                                        }
                                                                        className="rounded-full bg-emerald-600 text-white px-4 py-2 text-xs font-bold"
                                                                    >
                                                                        Menangkan
                                                                        Butik
                                                                    </button>
                                                                </>
                                                            )}
                                                            {[
                                                                "pending_payment",
                                                                "processing",
                                                            ].includes(
                                                                order.status,
                                                            ) && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleCancelOrder(
                                                                            order.id,
                                                                        )
                                                                    }
                                                                    title="Batalkan Pesanan"
                                                                    className="p-2.5 rounded-full bg-white border border-[#E6E0D6] text-[#777066] hover:border-rose-400 hover:text-rose-600 transition-colors"
                                                                >
                                                                    <Ban className="w-4 h-4" />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                </section>
                            )}

                            {/* =====================================================
                                3. KOMISI PLATFORM NUSALUXE
                               ===================================================== */}
                            {activeMenu === "finance" && (
                                <div className="space-y-7">
                                    <div className="admin-insight-panel rounded-[32px] bg-white border border-[#E6E0D6] p-6 sm:p-8">
                                        <div className="flex items-start justify-between gap-5">
                                            <div className="space-y-2">
                                                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8C682F]">
                                                    Komisi platform (
                                                    {
                                                        stats.commission_rate_percent
                                                    }
                                                    % per barang terjual)
                                                </span>
                                                <h2 className="text-lg font-bold text-[#211F1B]">
                                                    Total Komisi Tercatat: Rp{" "}
                                                    {Number(
                                                        stats.total_expected_commission ||
                                                            0,
                                                    ).toLocaleString("id-ID")}
                                                </h2>
                                                <p className="text-xs leading-5 text-[#6E6962]">
                                                    Sudah dilunasi: Rp{" "}
                                                    {Number(
                                                        stats.realized_commission ||
                                                            0,
                                                    ).toLocaleString(
                                                        "id-ID",
                                                    )}{" "}
                                                    • Belum dilunasi butik: Rp{" "}
                                                    {Number(
                                                        stats.pending_commission ||
                                                            0,
                                                    ).toLocaleString("id-ID")}
                                                </p>
                                            </div>
                                            <span className="admin-kpi-icon hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F3EBDD] text-[#795A2A] sm:flex">
                                                <Wallet className="h-5 w-5" />
                                            </span>
                                        </div>
                                        <p className="mt-5 rounded-xl border border-[#E6E0D6] bg-[#F7F2EB] p-4 text-sm font-semibold text-[#514734]">
                                            {settings.platform_bank_info ||
                                                "Instruksi pembayaran belum diatur."}
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                                        {filteredLedger.map((row) => (
                                            <div
                                                key={row.shop_id}
                                                className="admin-insight-panel rounded-[28px] bg-white border border-[#E6E0D6] p-6 space-y-4"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <h3 className="text-base font-bold text-[#211F1B]">
                                                            {row.shop_name}
                                                        </h3>
                                                        <p className="text-xs text-[#777066]">
                                                            {row.owner_name} •{" "}
                                                            {row.city_name}
                                                        </p>
                                                    </div>
                                                    <span className="admin-kpi-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3EBDD] text-[#795A2A]">
                                                        <Store className="h-4 w-4" />
                                                    </span>
                                                </div>

                                                <div className="rounded-2xl bg-[#F7F2EB] border border-[#E6E0D6] p-4 space-y-2 text-xs">
                                                    <div className="flex justify-between">
                                                        <span className="text-[#6E6962]">
                                                            Barang Terjual
                                                        </span>
                                                        <span className="font-bold text-[#211F1B]">
                                                            {row.total_orders ||
                                                                0}{" "}
                                                            pesanan
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-[#6E6962]">
                                                            Omzet Penjualan
                                                        </span>
                                                        <span className="font-semibold text-[#211F1B]">
                                                            Rp{" "}
                                                            {Number(
                                                                row.gross_completed ||
                                                                    0,
                                                            ).toLocaleString(
                                                                "id-ID",
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-[#6E6962]">
                                                            Komisi Super Admin (
                                                            {
                                                                stats.commission_rate_percent
                                                            }
                                                            %)
                                                        </span>
                                                        <span className="font-bold text-[#9A7638]">
                                                            + Rp{" "}
                                                            {Number(
                                                                row.platform_fee_cut ||
                                                                    0,
                                                            ).toLocaleString(
                                                                "id-ID",
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="pt-2 border-t border-[#E6E0D6] flex justify-between text-sm">
                                                        <span className="font-bold text-[#211F1B]">
                                                            Komisi belum lunas
                                                        </span>
                                                        <span className="font-bold text-emerald-700">
                                                            Rp{" "}
                                                            {Number(
                                                                row.commission_due ??
                                                                    0,
                                                            ).toLocaleString(
                                                                "id-ID",
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* =====================================================
                                4. KURASI MITRA BUTIK
                               ===================================================== */}
                            {activeMenu === "shops" && (
                                <section className="space-y-5">
                                    <div className="flex items-center gap-2">
                                        {[
                                            {
                                                key: "all",
                                                label: `Semua Butik (${shops.length})`,
                                            },
                                            {
                                                key: "pending",
                                                label: `Menunggu Kurasi (${stats.pending_shops || 0})`,
                                            },
                                            {
                                                key: "verified",
                                                label: `Terverifikasi (${stats.verified_shops || 0})`,
                                            },
                                        ].map((f) => (
                                            <button
                                                key={f.key}
                                                type="button"
                                                onClick={() =>
                                                    setShopFilter(f.key)
                                                }
                                                className={`rounded-full px-4 py-2 text-xs font-semibold border transition-all ${
                                                    shopFilter === f.key
                                                        ? "bg-[#211F1B] border-[#211F1B] text-white font-bold"
                                                        : "bg-white border-[#E6E0D6] text-[#5C5751]"
                                                }`}
                                            >
                                                {f.label}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                                        {filteredShops.map((shop) => (
                                            <div
                                                key={shop.id}
                                                className="rounded-[28px] bg-white border border-[#E6E0D6] p-6 flex flex-col justify-between gap-5"
                                            >
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A7638]">
                                                            <MapPin className="w-3.5 h-3.5" />
                                                            {shop.city_name ||
                                                                "Indonesia"}
                                                        </span>
                                                        {shop.is_verified ? (
                                                            <span className="rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-0.5 text-[10px] font-bold uppercase">
                                                                Terkurasi
                                                            </span>
                                                        ) : (
                                                            <span className="rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-3 py-0.5 text-[10px] font-bold uppercase">
                                                                Menunggu Kurasi
                                                            </span>
                                                        )}
                                                    </div>
                                                    <h3 className="text-lg font-bold text-[#211F1B]">
                                                        {shop.name}
                                                    </h3>
                                                    <p className="text-xs text-[#6E6962] line-clamp-2">
                                                        {shop.description ||
                                                            "Mitra desainer kurasi Nusaluxe."}
                                                    </p>
                                                    <p className="text-[11px] text-[#777066] pt-1">
                                                        Pemilik:{" "}
                                                        <strong className="text-[#211F1B]">
                                                            {shop.user?.name}
                                                        </strong>{" "}
                                                        ({shop.user?.email})
                                                    </p>
                                                    {editingShopId ===
                                                        shop.id && (
                                                        <form
                                                            onSubmit={
                                                                handleUpdateShop
                                                            }
                                                            className="space-y-2 pt-3"
                                                        >
                                                            <input
                                                                value={
                                                                    shopEditForm
                                                                        .data
                                                                        .name
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    shopEditForm.setData(
                                                                        "name",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Nama butik"
                                                                required
                                                            />
                                                            <select
                                                                value={
                                                                    shopEditForm
                                                                        .data
                                                                        .specialty
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    shopEditForm.setData(
                                                                        "specialty",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                            >
                                                                <option value="designer">
                                                                    Desainer
                                                                    busana
                                                                </option>
                                                                <option value="tailor">
                                                                    Penjahit /
                                                                    atelier
                                                                </option>
                                                                <option value="ethnic_artisan">
                                                                    Perajin
                                                                    busana etnik
                                                                </option>
                                                                <option value="atelier">
                                                                    Atelier
                                                                </option>
                                                            </select>
                                                            <input
                                                                value={
                                                                    shopEditForm
                                                                        .data
                                                                        .city_name
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    shopEditForm.setData(
                                                                        "city_name",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Kota butik"
                                                                required
                                                            />
                                                            <textarea
                                                                value={
                                                                    shopEditForm
                                                                        .data
                                                                        .description
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    shopEditForm.setData(
                                                                        "description",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Deskripsi butik"
                                                                rows="3"
                                                            />
                                                            <input
                                                                type="url"
                                                                value={
                                                                    shopEditForm
                                                                        .data
                                                                        .portfolio_url
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    shopEditForm.setData(
                                                                        "portfolio_url",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Portofolio butik"
                                                                placeholder="URL portofolio (opsional)"
                                                            />
                                                            <div className="flex gap-2">
                                                                <button
                                                                    type="submit"
                                                                    disabled={
                                                                        shopEditForm.processing
                                                                    }
                                                                    className="rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white"
                                                                >
                                                                    Simpan
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setEditingShopId(
                                                                            null,
                                                                        )
                                                                    }
                                                                    className="rounded-full border border-[#DED7CC] px-4 py-2 text-xs font-semibold"
                                                                >
                                                                    Batal
                                                                </button>
                                                            </div>
                                                        </form>
                                                    )}
                                                </div>

                                                <div>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            beginEditShop(shop)
                                                        }
                                                        className="mb-2 w-full rounded-full border border-[#DED7CC] px-4 py-2.5 text-xs font-semibold text-[#211F1B] hover:border-[#211F1B]"
                                                    >
                                                        Edit Profil Butik
                                                    </button>
                                                    {!shop.is_verified ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleVerifyShop(
                                                                    shop.id,
                                                                )
                                                            }
                                                            className="w-full rounded-full bg-[#211F1B] text-[#E5C890] hover:bg-[#9A7638] hover:text-white py-2.5 text-xs font-bold transition-all"
                                                        >
                                                            Setujui &amp;
                                                            Tayangkan Butik
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleRevokeShop(
                                                                    shop.id,
                                                                )
                                                            }
                                                            className="w-full rounded-full bg-white border border-rose-200 hover:bg-rose-50 py-2.5 text-xs font-semibold text-rose-700 transition-colors"
                                                        >
                                                            Tangguhkan
                                                            Operasional
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {/* =====================================================
                                5. MODERASI KATALOG (TOGGLE AKTIFKAN / NONAKTIFKAN)
                               ===================================================== */}
                            {activeMenu === "moderation" && (
                                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                                    {filteredProducts.map((p) => {
                                        const isProductActive = Boolean(
                                            p.is_active,
                                        );
                                        return (
                                            <div
                                                key={p.id}
                                                className={`rounded-[28px] bg-white border overflow-hidden flex flex-col justify-between group ${
                                                    isProductActive
                                                        ? "border-[#E6E0D6]"
                                                        : "border-rose-200 bg-rose-50/20"
                                                }`}
                                            >
                                                <div>
                                                    <div className="relative h-56 bg-[#FAF8F5] overflow-hidden">
                                                        <img
                                                            src={p.image_url}
                                                            alt={p.name}
                                                            className={`w-full h-full object-cover transition-transform duration-500 ${
                                                                isProductActive
                                                                    ? "group-hover:scale-105"
                                                                    : "grayscale opacity-75"
                                                            }`}
                                                        />
                                                        <span className="absolute top-3 left-3 rounded-full bg-white/95 border border-[#E6E0D6] px-3 py-1 text-[10px] font-bold text-[#9A7638]">
                                                            {p.category}
                                                        </span>
                                                        <span
                                                            className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                                                                isProductActive
                                                                    ? "bg-emerald-600 text-white"
                                                                    : "bg-rose-600 text-white"
                                                            }`}
                                                        >
                                                            {isProductActive
                                                                ? "Aktif"
                                                                : "Nonaktif"}
                                                        </span>
                                                        <span className="absolute bottom-3 left-3 rounded-full bg-[#211F1B]/85 px-3 py-1 text-xs font-bold text-white">
                                                            Rp{" "}
                                                            {Number(
                                                                p.price || 0,
                                                            ).toLocaleString(
                                                                "id-ID",
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="p-5 space-y-1">
                                                        <p className="text-[11px] font-semibold text-[#9A7638]">
                                                            {p.shop?.name ||
                                                                "-"}
                                                        </p>
                                                        <h3 className="text-sm font-bold text-[#211F1B] line-clamp-1">
                                                            {p.name}
                                                        </h3>
                                                        <p
                                                            className={`text-xs font-semibold ${
                                                                isProductActive
                                                                    ? "text-emerald-700"
                                                                    : "text-rose-700"
                                                            }`}
                                                        >
                                                            {isProductActive
                                                                ? "Aktif di katalog"
                                                                : "Nonaktif dari katalog"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="px-5 pb-5">
                                                    {editingProductId ===
                                                        p.id && (
                                                        <form
                                                            onSubmit={
                                                                handleUpdateProduct
                                                            }
                                                            className="mb-3 space-y-2"
                                                        >
                                                            <input
                                                                value={
                                                                    productEditForm
                                                                        .data
                                                                        .name
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    productEditForm.setData(
                                                                        "name",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Nama produk"
                                                                required
                                                            />
                                                            <input
                                                                value={
                                                                    productEditForm
                                                                        .data
                                                                        .category
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    productEditForm.setData(
                                                                        "category",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Kategori produk"
                                                                required
                                                            />
                                                            <input
                                                                value={
                                                                    productEditForm
                                                                        .data
                                                                        .material
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    productEditForm.setData(
                                                                        "material",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Bahan produk"
                                                                required
                                                            />
                                                            <textarea
                                                                value={
                                                                    productEditForm
                                                                        .data
                                                                        .description
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    productEditForm.setData(
                                                                        "description",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Deskripsi produk"
                                                                rows="3"
                                                                required
                                                            />
                                                            <input
                                                                type="number"
                                                                min="10000"
                                                                value={
                                                                    productEditForm
                                                                        .data
                                                                        .price
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    productEditForm.setData(
                                                                        "price",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Harga produk"
                                                                required
                                                            />
                                                            <label className="flex items-center gap-2 text-xs">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={
                                                                        productEditForm
                                                                            .data
                                                                            .is_active
                                                                    }
                                                                    onChange={(
                                                                        event,
                                                                    ) =>
                                                                        productEditForm.setData(
                                                                            "is_active",
                                                                            event
                                                                                .target
                                                                                .checked,
                                                                        )
                                                                    }
                                                                />
                                                                Tampilkan di
                                                                katalog
                                                            </label>
                                                            <div className="flex gap-2">
                                                                <button
                                                                    type="submit"
                                                                    disabled={
                                                                        productEditForm.processing
                                                                    }
                                                                    className="rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white"
                                                                >
                                                                    Simpan
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setEditingProductId(
                                                                            null,
                                                                        )
                                                                    }
                                                                    className="rounded-full border border-[#DED7CC] px-4 py-2 text-xs font-semibold"
                                                                >
                                                                    Batal
                                                                </button>
                                                            </div>
                                                        </form>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            beginEditProduct(p)
                                                        }
                                                        className="mb-2 w-full rounded-full border border-[#DED7CC] px-4 py-2 text-xs font-semibold text-[#211F1B] hover:border-[#211F1B]"
                                                    >
                                                        Edit Produk
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleToggleProductStatus(
                                                                p,
                                                            )
                                                        }
                                                        className={`w-full flex items-center justify-center gap-1.5 rounded-full border py-2 text-xs font-semibold transition-colors ${
                                                            isProductActive
                                                                ? "border-rose-300 text-rose-700 hover:bg-rose-600 hover:text-white"
                                                                : "border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-700"
                                                        }`}
                                                    >
                                                        <Power className="w-3.5 h-3.5" />
                                                        <span>
                                                            {isProductActive
                                                                ? "Nonaktifkan Produk"
                                                                : "Aktifkan Produk"}
                                                        </span>
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </section>
                            )}

                            {/* =====================================================
                                6. DIREKTORI PENGGUNA (BISA AKTIFKAN / NONAKTIFKAN)
                               ===================================================== */}
                            {activeMenu === "users" && (
                                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                    {filteredUsers.map((u) => {
                                        const isAccountActive =
                                            u.is_active !== false;
                                        return (
                                            <div
                                                key={u.id}
                                                className={`rounded-[26px] bg-white border p-5 flex flex-col justify-between gap-4 ${
                                                    isAccountActive
                                                        ? "border-[#E6E0D6]"
                                                        : "border-rose-300 bg-rose-50/30"
                                                }`}
                                            >
                                                {editingUserId === u.id ? (
                                                    <form
                                                        onSubmit={
                                                            handleUpdateUser
                                                        }
                                                        className="space-y-3"
                                                    >
                                                        <input
                                                            value={
                                                                userEditForm
                                                                    .data.name
                                                            }
                                                            onChange={(event) =>
                                                                userEditForm.setData(
                                                                    "name",
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                            aria-label="Nama pengguna"
                                                            required
                                                        />
                                                        <input
                                                            type="email"
                                                            value={
                                                                userEditForm
                                                                    .data.email
                                                            }
                                                            onChange={(event) =>
                                                                userEditForm.setData(
                                                                    "email",
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                            aria-label="Email pengguna"
                                                            required
                                                        />
                                                        <input
                                                            value={
                                                                userEditForm
                                                                    .data.phone
                                                            }
                                                            onChange={(event) =>
                                                                userEditForm.setData(
                                                                    "phone",
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                            aria-label="Nomor telepon pengguna"
                                                            placeholder="Nomor telepon"
                                                        />
                                                        <div className="flex gap-2">
                                                            <button
                                                                type="submit"
                                                                disabled={
                                                                    userEditForm.processing
                                                                }
                                                                className="rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white"
                                                            >
                                                                Simpan
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setEditingUserId(
                                                                        null,
                                                                    )
                                                                }
                                                                className="rounded-full border border-[#DED7CC] px-4 py-2 text-xs font-semibold"
                                                            >
                                                                Batal
                                                            </button>
                                                        </div>
                                                    </form>
                                                ) : (
                                                    <div className="min-w-0">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <p className="text-sm font-bold text-[#211F1B] truncate">
                                                                {u.name}
                                                            </p>
                                                            <span
                                                                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                                                    isAccountActive
                                                                        ? "bg-emerald-100 text-emerald-800"
                                                                        : "bg-rose-600 text-white"
                                                                }`}
                                                            >
                                                                {isAccountActive
                                                                    ? "Aktif"
                                                                    : "Nonaktif"}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-[#6E6962] truncate mt-0.5">
                                                            {u.email}
                                                        </p>
                                                        <p className="text-xs text-[#6E6962] truncate">
                                                            {u.phone ||
                                                                "Nomor telepon belum diisi"}
                                                        </p>
                                                        <p className="text-[10px] text-[#918A80] mt-1">
                                                            Bergabung{" "}
                                                            {new Date(
                                                                u.created_at,
                                                            ).toLocaleDateString(
                                                                "id-ID",
                                                            )}
                                                        </p>
                                                    </div>
                                                )}
                                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F0EAE0]">
                                                    <span
                                                        className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
                                                            u.role ===
                                                            "super_admin"
                                                                ? "bg-[#EFE3CD] text-[#795A2A]"
                                                                : u.role ===
                                                                    "admin"
                                                                  ? "bg-[#F3EBDD] text-[#795A2A]"
                                                                  : u.role ===
                                                                      "seller"
                                                                    ? "bg-sky-100 text-sky-800"
                                                                    : "bg-[#F4EFE7] text-[#5C5751]"
                                                        }`}
                                                    >
                                                        {u.role || "buyer"}
                                                    </span>
                                                    {u.id !== user?.id &&
                                                        u.role !==
                                                            "super_admin" &&
                                                        (u.role !== "admin" ||
                                                            isSuperAdmin) &&
                                                        editingUserId !==
                                                            u.id && (
                                                            <div className="flex gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        beginEditUser(
                                                                            u,
                                                                        )
                                                                    }
                                                                    className="rounded-full border border-[#DED7CC] px-3 py-1.5 text-xs font-semibold text-[#211F1B] hover:border-[#211F1B]"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleToggleUserStatus(
                                                                            u,
                                                                        )
                                                                    }
                                                                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                                                                        isAccountActive
                                                                            ? "border border-rose-300 text-rose-700 hover:bg-rose-600 hover:text-white"
                                                                            : "bg-emerald-600 text-white hover:bg-emerald-700"
                                                                    }`}
                                                                >
                                                                    {isAccountActive
                                                                        ? "Nonaktifkan"
                                                                        : "Aktifkan Akun"}
                                                                </button>
                                                            </div>
                                                        )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </section>
                            )}

                            {/* =====================================================
                                7. SUPER ADMIN: TIM ADMINISTRATOR
                               ===================================================== */}
                            {isSuperAdmin && activeMenu === "staff" && (
                                <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                    <form
                                        onSubmit={handleCreateStaff}
                                        className="lg:col-span-4 rounded-[32px] bg-white border border-[#E6E0D6] p-7 space-y-4 h-fit"
                                    >
                                        <div>
                                            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C682F]">
                                                Delegasi Otoritas
                                            </span>
                                            <h2 className="text-lg font-bold text-[#211F1B] mt-0.5">
                                                Tambah Admin Operasional
                                            </h2>
                                        </div>

                                        <input
                                            type="text"
                                            value={staffForm.data.name}
                                            onChange={(e) =>
                                                staffForm.setData(
                                                    "name",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Nama Lengkap Staf"
                                            required
                                            className="w-full rounded-2xl bg-[#FAF8F5] border border-[#E6E0D6] px-4 py-3 text-xs text-[#211F1B] focus:border-[#211F1B] focus:outline-none"
                                        />
                                        <input
                                            type="email"
                                            value={staffForm.data.email}
                                            onChange={(e) =>
                                                staffForm.setData(
                                                    "email",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Email Login (misal: ops@nusaluxe.id)"
                                            required
                                            className="w-full rounded-2xl bg-[#FAF8F5] border border-[#E6E0D6] px-4 py-3 text-xs text-[#211F1B] focus:border-[#211F1B] focus:outline-none"
                                        />
                                        <input
                                            type="password"
                                            value={staffForm.data.password}
                                            onChange={(e) =>
                                                staffForm.setData(
                                                    "password",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Kata Sandi Awal (min. 8 karakter)"
                                            required
                                            className="w-full rounded-2xl bg-[#FAF8F5] border border-[#E6E0D6] px-4 py-3 text-xs text-[#211F1B] focus:border-[#211F1B] focus:outline-none"
                                        />

                                        <button
                                            type="submit"
                                            disabled={staffForm.processing}
                                            className="w-full rounded-full bg-[#211F1B] text-[#E5C890] hover:bg-[#9A7638] hover:text-white py-3 text-xs font-bold uppercase tracking-[0.14em] transition-all"
                                        >
                                            Terbitkan Akses Admin
                                        </button>
                                    </form>

                                    <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
                                        {adminStaff.map((st) => {
                                            const isStaffActive =
                                                st.is_active !== false;
                                            return (
                                                <div
                                                    key={st.id}
                                                    className={`rounded-[28px] bg-white border p-6 flex flex-col justify-between gap-4 ${
                                                        isStaffActive
                                                            ? "border-[#E6E0D6]"
                                                            : "border-rose-300 bg-rose-50/30"
                                                    }`}
                                                >
                                                    {editingStaffId ===
                                                    st.id ? (
                                                        <form
                                                            onSubmit={
                                                                handleUpdateStaff
                                                            }
                                                            className="space-y-3"
                                                        >
                                                            <input
                                                                value={
                                                                    staffEditForm
                                                                        .data
                                                                        .name
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    staffEditForm.setData(
                                                                        "name",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Nama admin"
                                                                required
                                                            />
                                                            <input
                                                                type="email"
                                                                value={
                                                                    staffEditForm
                                                                        .data
                                                                        .email
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    staffEditForm.setData(
                                                                        "email",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Email admin"
                                                                required
                                                            />
                                                            <input
                                                                type="password"
                                                                value={
                                                                    staffEditForm
                                                                        .data
                                                                        .password
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    staffEditForm.setData(
                                                                        "password",
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-xl border border-[#DED7CC] px-3 py-2 text-sm"
                                                                aria-label="Kata sandi baru"
                                                                placeholder="Kata sandi baru (opsional)"
                                                            />
                                                            <div className="flex gap-2">
                                                                <button
                                                                    type="submit"
                                                                    disabled={
                                                                        staffEditForm.processing
                                                                    }
                                                                    className="rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white"
                                                                >
                                                                    Simpan
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setEditingStaffId(
                                                                            null,
                                                                        )
                                                                    }
                                                                    className="rounded-full border border-[#DED7CC] px-4 py-2 text-xs font-semibold"
                                                                >
                                                                    Batal
                                                                </button>
                                                            </div>
                                                        </form>
                                                    ) : (
                                                        <>
                                                            <div>
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span
                                                                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
                                                                            st.role ===
                                                                            "super_admin"
                                                                                ? "bg-[#EFE3CD] text-[#795A2A]"
                                                                                : "bg-[#F4EFE7] text-[#5C5751]"
                                                                        }`}
                                                                    >
                                                                        {st.role ===
                                                                        "super_admin"
                                                                            ? "Super Admin"
                                                                            : "Admin Operasional"}
                                                                    </span>
                                                                    {st.role !==
                                                                        "super_admin" && (
                                                                        <span
                                                                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                                                                isStaffActive
                                                                                    ? "bg-emerald-100 text-emerald-800"
                                                                                    : "bg-rose-600 text-white"
                                                                            }`}
                                                                        >
                                                                            {isStaffActive
                                                                                ? "Aktif"
                                                                                : "Nonaktif"}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <h3 className="text-base font-bold text-[#211F1B] mt-3">
                                                                    {st.name}
                                                                </h3>
                                                                <p className="text-xs text-[#6E6962]">
                                                                    {st.email}
                                                                </p>
                                                            </div>

                                                            {st.role !==
                                                                "super_admin" && (
                                                                <div className="flex gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            beginEditStaff(
                                                                                st,
                                                                            )
                                                                        }
                                                                        className="self-start rounded-full border border-[#DED7CC] px-4 py-1.5 text-xs font-semibold text-[#211F1B]"
                                                                    >
                                                                        Edit
                                                                        Admin
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            handleToggleStaffStatus(
                                                                                st,
                                                                            )
                                                                        }
                                                                        className={`self-start rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                                                                            isStaffActive
                                                                                ? "border border-rose-300 text-rose-700 hover:bg-rose-600 hover:text-white"
                                                                                : "bg-emerald-600 text-white hover:bg-emerald-700"
                                                                        }`}
                                                                    >
                                                                        {isStaffActive
                                                                            ? "Nonaktifkan"
                                                                            : "Aktifkan Akses"}
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>
                            )}

                            {/* =====================================================
                                8. SUPER ADMIN: AUDIT TRAIL
                               ===================================================== */}
                            {isSuperAdmin && activeMenu === "audit" && (
                                <section className="rounded-[32px] bg-white border border-[#E6E0D6] p-7 space-y-4">
                                    <h2 className="text-lg font-bold text-[#211F1B]">
                                        Jejak Aktivitas Super Admin &amp; Staf
                                    </h2>
                                    <div className="space-y-3">
                                        {auditLogs.map((log) => (
                                            <div
                                                key={log.id}
                                                className="rounded-2xl bg-[#FAF8F5] border border-[#E6E0D6] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                                            >
                                                <div className="space-y-0.5">
                                                    <div className="flex items-center gap-2">
                                                        <span className="rounded-full bg-[#EFE3CD] text-[#795A2A] px-2.5 py-0.5 text-[10px] font-bold">
                                                            {log.action}
                                                        </span>
                                                        <span className="font-bold text-[#211F1B]">
                                                            {log.target}
                                                        </span>
                                                    </div>
                                                    <p className="text-[#6E6962]">
                                                        {log.details}
                                                    </p>
                                                </div>
                                                <div className="text-right text-[11px] text-[#777066]">
                                                    <p className="font-bold text-[#211F1B]">
                                                        {log.actor_name}
                                                    </p>
                                                    <p>
                                                        {new Date(
                                                            log.created_at,
                                                        ).toLocaleString(
                                                            "id-ID",
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {/* =====================================================
                                9. SUPER ADMIN: KEBIJAKAN GLOBAL
                               ===================================================== */}
                            {isSuperAdmin && activeMenu === "settings" && (
                                <section className="max-w-2xl rounded-[32px] bg-white border border-[#E6E0D6] p-8 space-y-6">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C682F]">
                                            Global Platform Policy
                                        </span>
                                        <h2 className="text-xl font-bold text-[#211F1B] mt-0.5">
                                            Pengaturan Komisi &amp; Pelunasan
                                            Nusaluxe
                                        </h2>
                                    </div>

                                    <form
                                        onSubmit={handleSaveSettings}
                                        className="space-y-5"
                                    >
                                        <div>
                                            <label className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E6962] mb-1.5">
                                                Persentase Komisi Platform (%)
                                            </label>
                                            <input
                                                type="number"
                                                step="0.5"
                                                min="0"
                                                max="50"
                                                value={
                                                    settingsForm.data
                                                        .commission_rate_percent
                                                }
                                                onChange={(e) =>
                                                    settingsForm.setData(
                                                        "commission_rate_percent",
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                                className="w-full rounded-2xl bg-[#FAF8F5] border border-[#E6E0D6] px-4 py-3 text-sm font-bold text-[#211F1B] focus:border-[#211F1B] focus:outline-none"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E6962] mb-1.5">
                                                Instruksi Pembayaran Komisi ke
                                                Nusaluxe
                                            </label>
                                            <input
                                                type="text"
                                                value={
                                                    settingsForm.data
                                                        .platform_bank_info
                                                }
                                                onChange={(e) =>
                                                    settingsForm.setData(
                                                        "platform_bank_info",
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                                className="w-full rounded-2xl bg-[#FAF8F5] border border-[#E6E0D6] px-4 py-3 text-xs text-[#211F1B] focus:border-[#211F1B] focus:outline-none"
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={settingsForm.processing}
                                            className="rounded-full bg-[#211F1B] text-[#E5C890] hover:bg-[#9A7638] hover:text-white px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] transition-all"
                                        >
                                            Simpan Kebijakan
                                        </button>
                                    </form>
                                </section>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </div>
        </>
    );
}
