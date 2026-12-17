import React, { useMemo, useState } from "react";
import { Head, Link, router, useForm, usePage } from "@inertiajs/react";
import {
    ArrowLeft,
    ArrowUpRight,
    BadgeCheck,
    Banknote,
    Box,
    Check,
    ChevronRight,
    CircleAlert,
    Clock3,
    ImagePlus,
    Package,
    Pencil,
    Plus,
    ShoppingBag,
    Store,
    Truck,
    Wallet,
} from "lucide-react";

const SECTIONS = [
    { key: "overview", label: "Ringkasan", icon: Store },
    { key: "products", label: "Produk", icon: Package },
    { key: "create", label: "Tambah Barang", icon: Plus },
    { key: "orders", label: "Pesanan", icon: ShoppingBag },
    { key: "earnings", label: "Pendapatan", icon: Wallet },
];

const ORDER_STATUSES = [
    { key: "all", label: "Semua" },
    { key: "pending_payment", label: "Menunggu butik" },
    { key: "processing", label: "Diproses" },
    { key: "shipped", label: "Dikirim" },
    { key: "delivered", label: "Tiba" },
    { key: "completed", label: "Selesai" },
    { key: "cancelled", label: "Dibatalkan" },
    { key: "disputed", label: "Komplain" },
];

const CATEGORIES = [
    "Gaun & Kebaya",
    "Setelan & Jas",
    "Batik & Tenun",
    "Atasan & Outer",
];

const DEFAULT_SIZES = ["S", "M", "L", "XL"].map((size) => ({
    size,
    chest_cm: "",
    waist_cm: "",
    length_cm: "",
}));

const money = (amount) => `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;

const statusLabel = (status) =>
    ORDER_STATUSES.find((item) => item.key === status)?.label ?? status;

function SectionTitle({ eyebrow, title, action }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#9A7638]">
                    {eyebrow}
                </p>
                <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#211F1B]">
                    {title}
                </h1>
            </div>
            {action}
        </div>
    );
}

function StatCard({ label, value, note, icon: Icon }) {
    return (
        <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5 shadow-[0_8px_24px_rgba(61,48,30,0.05)]">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs font-medium text-[#777066]">
                        {label}
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-[#211F1B]">
                        {value}
                    </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4EFE7] text-[#8C682F]">
                    <Icon className="h-4 w-4" />
                </span>
            </div>
            {note && <p className="mt-3 text-[11px] text-[#777066]">{note}</p>}
        </div>
    );
}

function Field({ label, error, children }) {
    return (
        <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#514C44]">
                {label}
            </span>
            {children}
            {error && (
                <span className="block text-xs text-rose-700">{error}</span>
            )}
        </label>
    );
}

export default function SellerCenter({
    section = "overview",
    shop,
    stats = {},
    products = [],
    orders = [],
    earningsOrders = [],
    orderStatus = "all",
}) {
    const { flash } = usePage().props;
    const [editingProductId, setEditingProductId] = useState(null);
    const productForm = useForm({
        name: "",
        category: CATEGORIES[0],
        material: "",
        price: "",
        stock: "",
        weight: 500,
        size_chart: DEFAULT_SIZES,
        is_custom_tailor: false,
        estimated_days: 7,
        description: "",
        image_front: null,
        image_back: null,
        image_right: null,
        image_left: null,
    });
    const editForm = useForm({
        name: "",
        category: CATEGORIES[0],
        material: "",
        price: "",
        stock: "",
        weight: 500,
        description: "",
        is_active: true,
    });

    const productErrors = useMemo(
        () => productForm.errors,
        [productForm.errors],
    );

    const submitProduct = (event) => {
        event.preventDefault();
        productForm.post(route("seller.products.store"), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => productForm.reset(),
        });
    };

    const startEditingProduct = (product) => {
        setEditingProductId(product.id);
        editForm.setData({
            name: product.name,
            category: product.category,
            material: product.material,
            price: product.variants?.[0]?.price ?? product.price ?? "",
            stock: product.variants?.[0]?.stock ?? 0,
            weight: product.weight ?? 500,
            description: product.description,
            is_active: Boolean(product.is_active),
        });
    };

    const updateProduct = (event) => {
        event.preventDefault();
        editForm.patch(route("seller.products.update", editingProductId), {
            preserveScroll: true,
            onSuccess: () => setEditingProductId(null),
        });
    };

    const archiveProduct = (product) => {
        if (!window.confirm(`Arsipkan produk "${product.name}"?`)) {
            return;
        }

        router.patch(
            route("seller.products.archive", product.id),
            {},
            { preserveScroll: true },
        );
    };

    const updateSize = (index, key, value) => {
        productForm.setData(
            "size_chart",
            productForm.data.size_chart.map((row, rowIndex) =>
                rowIndex === index ? { ...row, [key]: value } : row,
            ),
        );
    };

    const updateOrder = (
        order,
        status,
        trackingNumber = order.tracking_number ?? "",
    ) => {
        router.patch(
            route("seller.orders.status", order.id),
            { status, tracking_number: trackingNumber },
            { preserveScroll: true },
        );
    };

    const shopApproved = shop?.status === "approved" && shop?.is_verified;
    const paginatedOrders = Array.isArray(orders)
        ? orders
        : (orders.data ?? []);
    const completedOrders = Array.isArray(earningsOrders)
        ? earningsOrders
        : (earningsOrders.data ?? []);

    return (
        <>
            <Head title={`${shop?.name ?? "Seller Centre"} — Nusaluxe`} />
            <div className="min-h-screen bg-[#F4EFE7] text-[#27231F]">
                <header className="sticky top-0 z-30 border-b border-[#E6E0D6] bg-[#FAF8F5]/95 backdrop-blur">
                    <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-4 sm:px-8">
                        <div className="flex min-w-0 items-center gap-3">
                            <Link
                                href="/"
                                className="font-serif text-xl font-semibold tracking-[0.12em] text-[#211F1B]"
                            >
                                NUSALUXE
                            </Link>
                            <ChevronRight className="h-4 w-4 shrink-0 text-[#B8AA94]" />
                            <span className="truncate text-sm font-medium text-[#6E6962]">
                                Seller Centre
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Link
                                href={route("seller.shops.profile")}
                                className="hidden rounded-full border border-[#E6E0D6] bg-white px-4 py-2 text-xs font-semibold text-[#514C44] hover:border-[#B89352] sm:inline-flex"
                            >
                                Profil toko
                            </Link>
                            <Link
                                href={route("akun.index")}
                                className="hidden rounded-full border border-[#E6E0D6] bg-white px-4 py-2 text-xs font-semibold text-[#514C44] hover:border-[#B89352] sm:inline-flex"
                            >
                                Profil pembeli
                            </Link>
                            <Link
                                href="/"
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#282520] px-4 py-2 text-xs font-semibold text-white hover:bg-[#443B2B]"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">
                                    Ke toko
                                </span>
                            </Link>
                        </div>
                    </div>
                </header>

                <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[230px_minmax(0,1fr)]">
                    <aside className="h-fit rounded-2xl border border-[#E6E0D6] bg-white p-4 shadow-[0_8px_24px_rgba(61,48,30,0.05)]">
                        <div className="mb-4 border-b border-[#F0EAE0] px-2 pb-4">
                            <div className="flex items-center gap-3">
                                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFE3CD] text-[#795A2A]">
                                    <Store className="h-5 w-5" />
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-[#211F1B]">
                                        {shop?.name}
                                    </p>
                                    <p className="truncate text-xs text-[#777066]">
                                        {shop?.city_name}
                                    </p>
                                </div>
                            </div>
                            <span
                                className={`mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                    shopApproved
                                        ? "bg-emerald-50 text-emerald-800"
                                        : "bg-amber-50 text-amber-800"
                                }`}
                            >
                                {shopApproved ? (
                                    <BadgeCheck className="h-3.5 w-3.5" />
                                ) : (
                                    <Clock3 className="h-3.5 w-3.5" />
                                )}
                                {shopApproved
                                    ? "Butik aktif"
                                    : "Menunggu persetujuan"}
                            </span>
                        </div>

                        <nav className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
                            {SECTIONS.map((item) => {
                                const Icon = item.icon;
                                const active = section === item.key;

                                return (
                                    <Link
                                        key={item.key}
                                        href={route("seller.center", {
                                            section: item.key,
                                        })}
                                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors ${
                                            active
                                                ? "bg-[#282520] text-white"
                                                : "text-[#625C53] hover:bg-[#F7F2EB]"
                                        }`}
                                    >
                                        <Icon className="h-4 w-4 shrink-0" />
                                        <span>{item.label}</span>
                                    </Link>
                                );
                            })}
                        </nav>
                    </aside>

                    <main className="min-w-0 space-y-6">
                        {flash?.success && (
                            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                                <Check className="h-4 w-4 shrink-0" />
                                {flash.success}
                            </div>
                        )}

                        {!shopApproved && (
                            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
                                <div>
                                    <p className="text-sm font-semibold">
                                        Butik sedang menunggu persetujuan
                                    </p>
                                    <p className="mt-1 text-xs leading-5">
                                        Produk baru belum dapat ditayangkan
                                        sampai Admin atau Super Admin menyetujui
                                        butik.
                                    </p>
                                </div>
                            </div>
                        )}

                        {section === "overview" && (
                            <section className="space-y-5">
                                <SectionTitle
                                    eyebrow="Seller Centre"
                                    title="Ringkasan toko"
                                    action={
                                        <Link
                                            href={route("seller.center", {
                                                section: "create",
                                            })}
                                            className="inline-flex items-center gap-2 rounded-full bg-[#282520] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#443B2B]"
                                        >
                                            <Plus className="h-4 w-4" />
                                            Tambah barang
                                        </Link>
                                    }
                                />
                                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                    <StatCard
                                        label="Produk aktif"
                                        value={stats.active_products_count}
                                        note={`${stats.products_count ?? 0} produk tersimpan`}
                                        icon={Package}
                                    />
                                    <StatCard
                                        label="Pesanan menunggu"
                                        value={stats.awaiting_orders_count}
                                        note="Perlu konfirmasi butik"
                                        icon={Clock3}
                                    />
                                    <StatCard
                                        label="Pesanan diproses"
                                        value={
                                            Number(
                                                stats.processing_orders_count ??
                                                    0,
                                            ) +
                                            Number(
                                                stats.shipped_orders_count ?? 0,
                                            )
                                        }
                                        note="Sedang diproses atau dikirim"
                                        icon={Truck}
                                    />
                                    <StatCard
                                        label="Pendapatan bersih tercatat"
                                        value={money(stats.net_revenue)}
                                        note="Dari pesanan yang selesai"
                                        icon={Banknote}
                                    />
                                </div>

                                <div className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
                                    <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5">
                                        <div className="mb-4 flex items-center justify-between gap-3">
                                            <div>
                                                <h2 className="text-base font-semibold text-[#211F1B]">
                                                    Produk toko
                                                </h2>
                                                <p className="mt-1 text-xs text-[#777066]">
                                                    Kelola stok dan informasi
                                                    barang.
                                                </p>
                                            </div>
                                            <Link
                                                href={route("seller.center", {
                                                    section: "products",
                                                })}
                                                className="text-xs font-semibold text-[#8C682F] hover:underline"
                                            >
                                                Lihat semua
                                            </Link>
                                        </div>
                                        {products.length === 0 ? (
                                            <EmptyState
                                                icon={Box}
                                                title="Belum ada produk"
                                                description="Tambahkan barang pertama untuk mulai mengisi etalase."
                                            />
                                        ) : (
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                {products
                                                    .slice(0, 4)
                                                    .map((product) => (
                                                        <ProductSummary
                                                            key={product.id}
                                                            product={product}
                                                        />
                                                    ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5">
                                        <h2 className="text-base font-semibold text-[#211F1B]">
                                            Ringkasan pendapatan
                                        </h2>
                                        <p className="mt-1 text-xs text-[#777066]">
                                            Berdasarkan pesanan selesai.
                                        </p>
                                        <div className="mt-5 space-y-4">
                                            <MoneyRow
                                                label="Omzet produk"
                                                value={money(stats.gross_sales)}
                                            />
                                            <MoneyRow
                                                label="Komisi platform"
                                                value={`− ${money(stats.platform_commission)}`}
                                            />
                                            <div className="border-t border-[#F0EAE0] pt-4">
                                                <MoneyRow
                                                    label="Pendapatan bersih"
                                                    value={money(
                                                        stats.net_revenue,
                                                    )}
                                                    strong
                                                />
                                            </div>
                                        </div>
                                        <p className="mt-5 rounded-xl bg-[#F7F2EB] p-3 text-[11px] leading-5 text-[#6E6962]">
                                            Pembayaran pembeli diterima butik
                                            secara langsung. Angka ini merupakan
                                            ringkasan transaksi, bukan saldo
                                            yang ditahan Nusaluxe.
                                        </p>
                                        <Link
                                            href={route("seller.center", {
                                                section: "earnings",
                                            })}
                                            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#8C682F]"
                                        >
                                            Detail pendapatan
                                            <ArrowUpRight className="h-3.5 w-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            </section>
                        )}

                        {section === "products" && (
                            <section className="space-y-5">
                                <SectionTitle
                                    eyebrow="Etalase"
                                    title="Produk toko"
                                    action={
                                        <Link
                                            href={route("seller.center", {
                                                section: "create",
                                            })}
                                            className="inline-flex items-center gap-2 rounded-full bg-[#282520] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#443B2B]"
                                        >
                                            <Plus className="h-4 w-4" />
                                            Tambah barang
                                        </Link>
                                    }
                                />
                                {products.length === 0 ? (
                                    <EmptyState
                                        icon={Package}
                                        title="Etalase masih kosong"
                                        description="Produk yang ditambahkan akan tampil di katalog setelah butik disetujui."
                                    />
                                ) : (
                                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                        {products.map((product) => (
                                            <article
                                                key={product.id}
                                                className="overflow-hidden rounded-2xl border border-[#E6E0D6] bg-white shadow-[0_8px_24px_rgba(61,48,30,0.05)]"
                                            >
                                                <ProductImage
                                                    product={product}
                                                />
                                                <div className="space-y-3 p-4">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="min-w-0">
                                                            <h2 className="truncate text-sm font-semibold text-[#211F1B]">
                                                                {product.name}
                                                            </h2>
                                                            <p className="mt-1 text-xs text-[#777066]">
                                                                {
                                                                    product.category
                                                                }{" "}
                                                                ·{" "}
                                                                {
                                                                    product.material
                                                                }
                                                            </p>
                                                        </div>
                                                        <span
                                                            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${product.is_active ? "bg-emerald-50 text-emerald-800" : "bg-[#F2EEE7] text-[#777066]"}`}
                                                        >
                                                            {product.is_active
                                                                ? "Aktif"
                                                                : "Diarsipkan"}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between border-t border-[#F0EAE0] pt-3 text-xs">
                                                        <span className="font-semibold text-[#8C682F]">
                                                            {money(
                                                                product.price,
                                                            )}
                                                        </span>
                                                        <span className="text-[#777066]">
                                                            Stok{" "}
                                                            {product.variants?.reduce(
                                                                (
                                                                    total,
                                                                    variant,
                                                                ) =>
                                                                    total +
                                                                    Number(
                                                                        variant.stock ||
                                                                            0,
                                                                    ),
                                                                0,
                                                            ) ?? 0}
                                                        </span>
                                                    </div>
                                                    {editingProductId ===
                                                    product.id ? (
                                                        <form
                                                            onSubmit={
                                                                updateProduct
                                                            }
                                                            className="space-y-3 border-t border-[#F0EAE0] pt-3"
                                                        >
                                                            <Field
                                                                label="Nama produk"
                                                                error={
                                                                    editForm
                                                                        .errors
                                                                        .name
                                                                }
                                                            >
                                                                <input
                                                                    className="seller-input"
                                                                    value={
                                                                        editForm
                                                                            .data
                                                                            .name
                                                                    }
                                                                    onChange={(
                                                                        event,
                                                                    ) =>
                                                                        editForm.setData(
                                                                            "name",
                                                                            event
                                                                                .target
                                                                                .value,
                                                                        )
                                                                    }
                                                                    required
                                                                />
                                                            </Field>
                                                            <div className="grid grid-cols-2 gap-3">
                                                                <Field label="Kategori">
                                                                    <select
                                                                        className="seller-input"
                                                                        value={
                                                                            editForm
                                                                                .data
                                                                                .category
                                                                        }
                                                                        onChange={(
                                                                            event,
                                                                        ) =>
                                                                            editForm.setData(
                                                                                "category",
                                                                                event
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                    >
                                                                        {CATEGORIES.map(
                                                                            (
                                                                                category,
                                                                            ) => (
                                                                                <option
                                                                                    key={
                                                                                        category
                                                                                    }
                                                                                >
                                                                                    {
                                                                                        category
                                                                                    }
                                                                                </option>
                                                                            ),
                                                                        )}
                                                                    </select>
                                                                </Field>
                                                                <Field label="Bahan">
                                                                    <input
                                                                        className="seller-input"
                                                                        value={
                                                                            editForm
                                                                                .data
                                                                                .material
                                                                        }
                                                                        onChange={(
                                                                            event,
                                                                        ) =>
                                                                            editForm.setData(
                                                                                "material",
                                                                                event
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        required
                                                                    />
                                                                </Field>
                                                            </div>
                                                            <div className="grid grid-cols-2 gap-3">
                                                                <Field
                                                                    label="Harga"
                                                                    error={
                                                                        editForm
                                                                            .errors
                                                                            .price
                                                                    }
                                                                >
                                                                    <input
                                                                        type="number"
                                                                        min="10000"
                                                                        className="seller-input"
                                                                        value={
                                                                            editForm
                                                                                .data
                                                                                .price
                                                                        }
                                                                        onChange={(
                                                                            event,
                                                                        ) =>
                                                                            editForm.setData(
                                                                                "price",
                                                                                event
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        required
                                                                    />
                                                                </Field>
                                                                <Field
                                                                    label="Stok per ukuran"
                                                                    error={
                                                                        editForm
                                                                            .errors
                                                                            .stock
                                                                    }
                                                                >
                                                                    <input
                                                                        type="number"
                                                                        min="0"
                                                                        className="seller-input"
                                                                        value={
                                                                            editForm
                                                                                .data
                                                                                .stock
                                                                        }
                                                                        onChange={(
                                                                            event,
                                                                        ) =>
                                                                            editForm.setData(
                                                                                "stock",
                                                                                event
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        required
                                                                    />
                                                                </Field>
                                                            </div>
                                                            <Field
                                                                label="Berat per potong (gram)"
                                                                error={
                                                                    editForm
                                                                        .errors
                                                                        .weight
                                                                }
                                                            >
                                                                <input
                                                                    type="number"
                                                                    min="1"
                                                                    max="30000"
                                                                    className="seller-input"
                                                                    value={
                                                                        editForm
                                                                            .data
                                                                            .weight
                                                                    }
                                                                    onChange={(
                                                                        event,
                                                                    ) =>
                                                                        editForm.setData(
                                                                            "weight",
                                                                            event
                                                                                .target
                                                                                .value,
                                                                        )
                                                                    }
                                                                    required
                                                                />
                                                            </Field>
                                                            <Field
                                                                label="Deskripsi"
                                                                error={
                                                                    editForm
                                                                        .errors
                                                                        .description
                                                                }
                                                            >
                                                                <textarea
                                                                    className="seller-input"
                                                                    rows="3"
                                                                    value={
                                                                        editForm
                                                                            .data
                                                                            .description
                                                                    }
                                                                    onChange={(
                                                                        event,
                                                                    ) =>
                                                                        editForm.setData(
                                                                            "description",
                                                                            event
                                                                                .target
                                                                                .value,
                                                                        )
                                                                    }
                                                                    required
                                                                />
                                                            </Field>
                                                            <label className="flex items-center gap-2 text-xs text-[#514C44]">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={
                                                                        editForm
                                                                            .data
                                                                            .is_active
                                                                    }
                                                                    onChange={(
                                                                        event,
                                                                    ) =>
                                                                        editForm.setData(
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
                                                                    disabled={
                                                                        editForm.processing
                                                                    }
                                                                    className="rounded-full bg-[#282520] px-4 py-2 text-xs font-semibold text-white"
                                                                >
                                                                    Simpan
                                                                    perubahan
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setEditingProductId(
                                                                            null,
                                                                        )
                                                                    }
                                                                    className="rounded-full border border-[#E6E0D6] px-4 py-2 text-xs font-semibold text-[#514C44]"
                                                                >
                                                                    Batal
                                                                </button>
                                                            </div>
                                                        </form>
                                                    ) : (
                                                        <div className="flex gap-2 border-t border-[#F0EAE0] pt-3">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    startEditingProduct(
                                                                        product,
                                                                    )
                                                                }
                                                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E6E0D6] px-3 py-2 text-xs font-semibold text-[#514C44] hover:border-[#B89352]"
                                                            >
                                                                <Pencil className="h-3.5 w-3.5" />
                                                                Edit produk
                                                            </button>
                                                            {product.is_active && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        archiveProduct(
                                                                            product,
                                                                        )
                                                                    }
                                                                    className="rounded-full border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                                                >
                                                                    Arsipkan
                                                                </button>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </section>
                        )}

                        {section === "create" && (
                            <section className="space-y-5">
                                <SectionTitle
                                    eyebrow="Etalase"
                                    title="Tambah barang"
                                />
                                {!shopApproved ? (
                                    <PendingShopNotice />
                                ) : (
                                    <form
                                        onSubmit={submitProduct}
                                        className="rounded-2xl border border-[#E6E0D6] bg-white p-5 shadow-[0_8px_24px_rgba(61,48,30,0.05)] sm:p-7"
                                    >
                                        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
                                            <div className="space-y-4">
                                                <Field
                                                    label="Nama barang"
                                                    error={productErrors.name}
                                                >
                                                    <input
                                                        className="seller-input"
                                                        value={
                                                            productForm.data
                                                                .name
                                                        }
                                                        onChange={(event) =>
                                                            productForm.setData(
                                                                "name",
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                        placeholder="Contoh: Kebaya Tenun Modern"
                                                        required
                                                    />
                                                </Field>
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <Field
                                                        label="Kategori"
                                                        error={
                                                            productErrors.category
                                                        }
                                                    >
                                                        <select
                                                            className="seller-input"
                                                            value={
                                                                productForm.data
                                                                    .category
                                                            }
                                                            onChange={(event) =>
                                                                productForm.setData(
                                                                    "category",
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                        >
                                                            {CATEGORIES.map(
                                                                (category) => (
                                                                    <option
                                                                        key={
                                                                            category
                                                                        }
                                                                    >
                                                                        {
                                                                            category
                                                                        }
                                                                    </option>
                                                                ),
                                                            )}
                                                        </select>
                                                    </Field>
                                                    <Field
                                                        label="Bahan utama"
                                                        error={
                                                            productErrors.material
                                                        }
                                                    >
                                                        <input
                                                            className="seller-input"
                                                            value={
                                                                productForm.data
                                                                    .material
                                                            }
                                                            onChange={(event) =>
                                                                productForm.setData(
                                                                    "material",
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="Tenun ikat dan sutra"
                                                            required
                                                        />
                                                    </Field>
                                                </div>
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <Field
                                                        label="Harga jual (Rp)"
                                                        error={
                                                            productErrors.price
                                                        }
                                                    >
                                                        <input
                                                            type="number"
                                                            min="10000"
                                                            className="seller-input"
                                                            value={
                                                                productForm.data
                                                                    .price
                                                            }
                                                            onChange={(event) =>
                                                                productForm.setData(
                                                                    "price",
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            required
                                                        />
                                                    </Field>
                                                    <Field
                                                        label="Stok per ukuran"
                                                        error={
                                                            productErrors.stock
                                                        }
                                                    >
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max="100000"
                                                            className="seller-input"
                                                            value={
                                                                productForm.data
                                                                    .stock
                                                            }
                                                            onChange={(event) =>
                                                                productForm.setData(
                                                                    "stock",
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            required
                                                        />
                                                    </Field>
                                                </div>
                                                <Field
                                                    label="Berat per potong (gram)"
                                                    error={productErrors.weight}
                                                >
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max="30000"
                                                        className="seller-input"
                                                        value={
                                                            productForm.data
                                                                .weight
                                                        }
                                                        onChange={(event) =>
                                                            productForm.setData(
                                                                "weight",
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                        required
                                                    />
                                                </Field>
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <Field
                                                        label="Waktu pengerjaan (hari)"
                                                        error={
                                                            productErrors.estimated_days
                                                        }
                                                    >
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            max="90"
                                                            className="seller-input"
                                                            value={
                                                                productForm.data
                                                                    .estimated_days
                                                            }
                                                            onChange={(event) =>
                                                                productForm.setData(
                                                                    "estimated_days",
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            required
                                                        />
                                                    </Field>
                                                    <label className="flex items-center gap-2 self-end pb-3 text-xs text-[#514C44]">
                                                        <input
                                                            type="checkbox"
                                                            checked={
                                                                productForm.data
                                                                    .is_custom_tailor
                                                            }
                                                            onChange={(event) =>
                                                                productForm.setData(
                                                                    "is_custom_tailor",
                                                                    event.target
                                                                        .checked,
                                                                )
                                                            }
                                                        />
                                                        Menerima jahit khusus
                                                    </label>
                                                </div>
                                                <Field
                                                    label="Deskripsi barang"
                                                    error={
                                                        productErrors.description
                                                    }
                                                >
                                                    <textarea
                                                        className="seller-input"
                                                        rows="5"
                                                        value={
                                                            productForm.data
                                                                .description
                                                        }
                                                        onChange={(event) =>
                                                            productForm.setData(
                                                                "description",
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                        placeholder="Jelaskan bahan, detail, dan perawatan produk."
                                                        required
                                                    />
                                                </Field>
                                            </div>

                                            <div className="space-y-4">
                                                <div className="rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] p-4">
                                                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#413D37]">
                                                        <ImagePlus className="h-4 w-4 text-[#8C682F]" />
                                                        Foto produk
                                                    </div>
                                                    <div className="grid gap-3 sm:grid-cols-2">
                                                        {[
                                                            [
                                                                "image_front",
                                                                "Tampak depan",
                                                            ],
                                                            [
                                                                "image_back",
                                                                "Tampak belakang",
                                                            ],
                                                            [
                                                                "image_right",
                                                                "Samping kanan",
                                                            ],
                                                            [
                                                                "image_left",
                                                                "Samping kiri",
                                                            ],
                                                        ].map(
                                                            ([
                                                                field,
                                                                label,
                                                            ]) => (
                                                                <Field
                                                                    key={field}
                                                                    label={
                                                                        label
                                                                    }
                                                                    error={
                                                                        productErrors[
                                                                            field
                                                                        ]
                                                                    }
                                                                >
                                                                    <input
                                                                        type="file"
                                                                        accept="image/jpeg,image/png,image/webp"
                                                                        className="seller-input file:mr-2 file:rounded-full file:border-0 file:bg-[#EFE3CD] file:px-3 file:py-1 file:text-[11px] file:font-semibold file:text-[#795A2A]"
                                                                        onChange={(
                                                                            event,
                                                                        ) =>
                                                                            productForm.setData(
                                                                                field,
                                                                                event
                                                                                    .target
                                                                                    .files?.[0] ??
                                                                                    null,
                                                                            )
                                                                        }
                                                                        required={
                                                                            field ===
                                                                            "image_front"
                                                                        }
                                                                    />
                                                                </Field>
                                                            ),
                                                        )}
                                                    </div>
                                                    <p className="mt-2 text-[11px] text-[#777066]">
                                                        JPG, PNG, atau WebP,
                                                        maksimal 4 MB per foto.
                                                    </p>
                                                </div>

                                                <div className="rounded-xl border border-[#E6E0D6] bg-white p-4">
                                                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#413D37]">
                                                        <Box className="h-4 w-4 text-[#8C682F]" />
                                                        Ukuran dan stok
                                                    </div>
                                                    <div className="space-y-2">
                                                        {productForm.data.size_chart.map(
                                                            (row, index) => (
                                                                <div
                                                                    key={`${row.size}-${index}`}
                                                                    className="grid grid-cols-[0.65fr_1fr_1fr_1fr] gap-2"
                                                                >
                                                                    <input
                                                                        aria-label="Ukuran"
                                                                        className="seller-input"
                                                                        value={
                                                                            row.size
                                                                        }
                                                                        onChange={(
                                                                            event,
                                                                        ) =>
                                                                            updateSize(
                                                                                index,
                                                                                "size",
                                                                                event
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        required
                                                                    />
                                                                    <input
                                                                        aria-label={`Dada ukuran ${row.size}`}
                                                                        className="seller-input"
                                                                        type="number"
                                                                        step="0.5"
                                                                        placeholder="Dada cm"
                                                                        value={
                                                                            row.chest_cm
                                                                        }
                                                                        onChange={(
                                                                            event,
                                                                        ) =>
                                                                            updateSize(
                                                                                index,
                                                                                "chest_cm",
                                                                                event
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                    />
                                                                    <input
                                                                        aria-label={`Pinggang ukuran ${row.size}`}
                                                                        className="seller-input"
                                                                        type="number"
                                                                        step="0.5"
                                                                        placeholder="Pinggang"
                                                                        value={
                                                                            row.waist_cm
                                                                        }
                                                                        onChange={(
                                                                            event,
                                                                        ) =>
                                                                            updateSize(
                                                                                index,
                                                                                "waist_cm",
                                                                                event
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                    />
                                                                    <input
                                                                        aria-label={`Panjang ukuran ${row.size}`}
                                                                        className="seller-input"
                                                                        type="number"
                                                                        step="0.5"
                                                                        placeholder="Panjang"
                                                                        value={
                                                                            row.length_cm
                                                                        }
                                                                        onChange={(
                                                                            event,
                                                                        ) =>
                                                                            updateSize(
                                                                                index,
                                                                                "length_cm",
                                                                                event
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                    />
                                                                </div>
                                                            ),
                                                        )}
                                                    </div>
                                                    {productErrors.size_chart && (
                                                        <p className="mt-2 text-xs text-rose-700">
                                                            {
                                                                productErrors.size_chart
                                                            }
                                                        </p>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            productForm.setData(
                                                                "size_chart",
                                                                [
                                                                    ...productForm
                                                                        .data
                                                                        .size_chart,
                                                                    {
                                                                        size: "",
                                                                        chest_cm:
                                                                            "",
                                                                        waist_cm:
                                                                            "",
                                                                        length_cm:
                                                                            "",
                                                                    },
                                                                ],
                                                            )
                                                        }
                                                        className="mt-3 text-xs font-semibold text-[#8C682F] hover:underline"
                                                    >
                                                        + Tambah ukuran
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EAE0] pt-5">
                                            <p className="max-w-xl text-xs leading-5 text-[#777066]">
                                                Produk baru akan tampil pada
                                                katalog butik yang sudah
                                                disetujui. Harga dan stok
                                                diterapkan pada setiap ukuran.
                                            </p>
                                            <button
                                                type="submit"
                                                disabled={
                                                    productForm.processing
                                                }
                                                className="rounded-full bg-[#282520] px-6 py-3 text-xs font-semibold text-white hover:bg-[#443B2B] disabled:opacity-50"
                                            >
                                                {productForm.processing
                                                    ? "Menyimpan..."
                                                    : "Simpan produk"}
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </section>
                        )}

                        {section === "orders" && (
                            <section className="space-y-5">
                                <SectionTitle
                                    eyebrow="Transaksi"
                                    title="Pesanan toko"
                                />
                                <div className="flex gap-1 overflow-x-auto rounded-xl border border-[#E6E0D6] bg-white p-1.5">
                                    {ORDER_STATUSES.map((status) => (
                                        <Link
                                            key={status.key}
                                            href={route("seller.center", {
                                                section: "orders",
                                                ...(status.key !== "all"
                                                    ? { status: status.key }
                                                    : {}),
                                            })}
                                            className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold ${
                                                orderStatus === status.key
                                                    ? "bg-[#282520] text-white"
                                                    : "text-[#625C53] hover:bg-[#F7F2EB]"
                                            }`}
                                        >
                                            {status.label}
                                        </Link>
                                    ))}
                                </div>
                                {paginatedOrders.length === 0 ? (
                                    <EmptyState
                                        icon={ShoppingBag}
                                        title="Belum ada pesanan"
                                        description="Pesanan baru dari pembeli akan muncul di sini."
                                    />
                                ) : (
                                    <div className="space-y-3">
                                        {paginatedOrders.map((order) => (
                                            <OrderCard
                                                key={order.id}
                                                order={order}
                                                onUpdate={updateOrder}
                                            />
                                        ))}
                                    </div>
                                )}
                                <PaginationLinks paginator={orders} />
                            </section>
                        )}

                        {section === "earnings" && (
                            <section className="space-y-5">
                                <SectionTitle
                                    eyebrow="Keuangan toko"
                                    title="Pendapatan"
                                />
                                <div className="grid gap-4 md:grid-cols-3">
                                    <StatCard
                                        label="Omzet barang selesai"
                                        value={money(stats.gross_sales)}
                                        note={`${stats.completed_orders_count ?? 0} pesanan selesai`}
                                        icon={ShoppingBag}
                                    />
                                    <StatCard
                                        label="Komisi platform"
                                        value={money(stats.platform_commission)}
                                        note="Dicatat per pesanan selesai"
                                        icon={Wallet}
                                    />
                                    <StatCard
                                        label="Pendapatan bersih tercatat"
                                        value={money(stats.net_revenue)}
                                        note="Setelah komisi platform"
                                        icon={Banknote}
                                    />
                                </div>
                                <div className="rounded-2xl border border-[#E6E0D6] bg-[#F7F2EB] p-4 text-xs leading-5 text-[#6E6962]">
                                    Dana transaksi tidak ditahan oleh Nusaluxe.
                                    Pembeli membayar butik secara langsung;
                                    angka pendapatan di bawah adalah catatan
                                    nilai pesanan selesai dan bukan saldo dompet
                                    atau pencairan otomatis.
                                </div>
                                {completedOrders.length === 0 ? (
                                    <EmptyState
                                        icon={Banknote}
                                        title="Belum ada pendapatan tercatat"
                                        description="Pendapatan dicatat setelah pesanan berstatus selesai."
                                    />
                                ) : (
                                    <div className="overflow-hidden rounded-2xl border border-[#E6E0D6] bg-white">
                                        <div className="overflow-x-auto">
                                            <table className="w-full min-w-[640px] text-left text-xs">
                                                <thead className="bg-[#F7F2EB] text-[#625C53]">
                                                    <tr>
                                                        <th className="px-4 py-3 font-semibold">
                                                            Pesanan
                                                        </th>
                                                        <th className="px-4 py-3 font-semibold">
                                                            Tanggal
                                                        </th>
                                                        <th className="px-4 py-3 font-semibold">
                                                            Omzet
                                                        </th>
                                                        <th className="px-4 py-3 font-semibold">
                                                            Komisi
                                                        </th>
                                                        <th className="px-4 py-3 text-right font-semibold">
                                                            Bersih
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-[#F0EAE0]">
                                                    {completedOrders.map(
                                                        (order) => (
                                                            <tr key={order.id}>
                                                                <td className="px-4 py-3">
                                                                    <p className="font-semibold text-[#211F1B]">
                                                                        {order.order_code ??
                                                                            order.order_number}
                                                                    </p>
                                                                    <p className="mt-1 text-[#777066]">
                                                                        {
                                                                            order
                                                                                .product
                                                                                ?.name
                                                                        }{" "}
                                                                        ·{" "}
                                                                        {
                                                                            order
                                                                                .buyer
                                                                                ?.name
                                                                        }
                                                                    </p>
                                                                </td>
                                                                <td className="px-4 py-3 text-[#625C53]">
                                                                    {new Date(
                                                                        order.created_at,
                                                                    ).toLocaleDateString(
                                                                        "id-ID",
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3 text-[#625C53]">
                                                                    {money(
                                                                        order.subtotal,
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3 text-[#625C53]">
                                                                    {money(
                                                                        order.platform_fee,
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3 text-right font-semibold text-[#514734]">
                                                                    {money(
                                                                        order.seller_net_amount,
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        ),
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                        <PaginationLinks
                                            paginator={earningsOrders}
                                        />
                                    </div>
                                )}
                            </section>
                        )}
                    </main>
                </div>
            </div>
        </>
    );
}

function ProductImage({ product }) {
    return (
        <div className="h-48 bg-[#F4EFE7]">
            <img
                src={product.image_url}
                alt={product.name}
                className="h-full w-full object-cover"
            />
        </div>
    );
}

function ProductSummary({ product }) {
    return (
        <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[#F0EAE0] p-3">
            <img
                src={product.image_url}
                alt=""
                className="h-14 w-12 shrink-0 rounded-lg bg-[#F4EFE7] object-cover"
            />
            <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#211F1B]">
                    {product.name}
                </p>
                <p className="mt-1 text-xs text-[#8C682F]">
                    {money(product.price)}
                </p>
            </div>
        </div>
    );
}

function MoneyRow({ label, value, strong = false }) {
    return (
        <div className="flex items-center justify-between gap-3 text-xs">
            <span
                className={
                    strong ? "font-semibold text-[#413D37]" : "text-[#777066]"
                }
            >
                {label}
            </span>
            <span
                className={
                    strong
                        ? "font-semibold text-[#211F1B]"
                        : "font-medium text-[#514C44]"
                }
            >
                {value}
            </span>
        </div>
    );
}

function EmptyState({ icon: Icon, title, description }) {
    return (
        <div className="rounded-2xl border border-dashed border-[#DED7CC] bg-[#FAF8F5] px-5 py-10 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFE3CD] text-[#8C682F]">
                <Icon className="h-5 w-5" />
            </span>
            <p className="mt-3 text-sm font-semibold text-[#413D37]">{title}</p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-[#777066]">
                {description}
            </p>
        </div>
    );
}

function PendingShopNotice() {
    return (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
            Tambah barang akan aktif setelah pengajuan butik disetujui Admin
            atau Super Admin.
        </div>
    );
}

function OrderCard({ order, onUpdate }) {
    const [trackingNumber, setTrackingNumber] = useState(
        order.tracking_number ?? "",
    );

    return (
        <article className="rounded-2xl border border-[#E6E0D6] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0EAE0] pb-3">
                <div>
                    <p className="text-xs font-semibold text-[#211F1B]">
                        {order.order_code ?? order.order_number}
                    </p>
                    <p className="mt-1 text-xs text-[#777066]">
                        {order.buyer?.name ?? "Pembeli"} ·{" "}
                        {new Date(order.created_at).toLocaleDateString("id-ID")}
                    </p>
                    {order.tracking_number && (
                        <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-[#F7F2EB] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#795A2A]">
                            Resi: {order.tracking_number}
                        </p>
                    )}
                </div>
                <span className="rounded-full bg-[#F3EBDD] px-2.5 py-1 text-[10px] font-semibold text-[#795A2A]">
                    {statusLabel(order.status)}
                </span>
            </div>
            <div className="flex items-center gap-3 py-4">
                <img
                    src={order.product?.image_url}
                    alt=""
                    className="h-16 w-14 rounded-lg bg-[#F4EFE7] object-cover"
                />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#211F1B]">
                        {order.product?.name ?? "Produk"}
                    </p>
                    <p className="mt-1 text-xs text-[#777066]">
                        Ukuran {order.standard_size ?? "Kustom"} · Qty{" "}
                        {order.quantity}
                    </p>
                </div>
                <p className="text-sm font-semibold text-[#514734]">
                    {money(order.total_amount)}
                </p>
            </div>
            {order.status === "pending_payment" && (
                <button
                    type="button"
                    onClick={() => onUpdate(order, "processing")}
                    className="rounded-full bg-[#282520] px-4 py-2 text-xs font-semibold text-white hover:bg-[#443B2B]"
                >
                    Konfirmasi pembayaran
                </button>
            )}
            {order.status === "processing" && (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        onUpdate(order, "shipped", trackingNumber);
                    }}
                    className="flex flex-wrap items-center gap-2"
                >
                    <input
                        className="seller-input min-w-[200px] flex-1"
                        value={trackingNumber}
                        onChange={(event) =>
                            setTrackingNumber(event.target.value)
                        }
                        placeholder="Resi otomatis dibuat saat dikirim (atau isi manual)"
                    />
                    <button className="rounded-full bg-[#282520] px-4 py-2 text-xs font-semibold text-white hover:bg-[#443B2B]">
                        Tandai dikirim &amp; generate resi
                    </button>
                </form>
            )}
            {order.status === "shipped" && (
                <button
                    type="button"
                    onClick={() => onUpdate(order, "delivered")}
                    className="rounded-full border border-[#E6E0D6] px-4 py-2 text-xs font-semibold text-[#514C44] hover:border-[#B89352]"
                >
                    Tandai tiba
                </button>
            )}
        </article>
    );
}

function PaginationLinks({ paginator }) {
    if (!paginator || Array.isArray(paginator) || !paginator.links?.length) {
        return null;
    }

    return (
        <nav className="flex flex-wrap gap-2 border-t border-[#F0EAE0] p-4">
            {paginator.links.map((link, index) =>
                link.url ? (
                    <Link
                        key={`${link.label}-${index}`}
                        href={link.url}
                        preserveScroll
                        className={`rounded-lg px-3 py-2 text-xs ${
                            link.active
                                ? "bg-[#282520] text-white"
                                : "border border-[#E6E0D6] bg-white text-[#514C44]"
                        }`}
                    >
                        {link.label
                            .replace("&laquo;", "«")
                            .replace("&raquo;", "»")}
                    </Link>
                ) : null,
            )}
        </nav>
    );
}
