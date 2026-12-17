import React, { useState, useMemo } from "react";
import { Head, Link, router, useForm, usePage } from "@inertiajs/react";
import {
    ShoppingBag,
    Ruler,
    User,
    Mail,
    Phone,
    Truck,
    CheckCircle2,
    Clock,
    Scissors,
    ArrowLeft,
    PackageCheck,
    CreditCard,
    MapPin,
    Store,
} from "lucide-react";

const STATUS_TABS = [
    { key: "all", label: "Semua" },
    { key: "pending_payment", label: "Menunggu Pembayaran" },
    { key: "processing", label: "Diproses" },
    { key: "shipped", label: "Dikirim" },
    { key: "delivered", label: "Tiba" },
    { key: "completed", label: "Selesai" },
    { key: "cancelled", label: "Dibatalkan" },
    { key: "disputed", label: "Komplain" },
];

export default function BuyerProfile({
    orders = [],
    myMeasurements = [],
    myShop = null,
    cartsCount = 0,
}) {
    const { auth, flash } = usePage().props;
    const user = auth?.user;

    const [activeSection, setActiveSection] = useState("orders");
    const [statusTab, setStatusTab] = useState("all");

    const measurementForm = useForm({
        label: "Ukuran Pribadi",
        chest: "",
        waist: "",
        hips: "",
        shoulder: "",
        sleeve_length: "",
        dress_length: "",
        notes: "",
    });

    const filteredOrders = useMemo(() => {
        if (statusTab === "all") return orders;
        return orders.filter((o) => o.status === statusTab);
    }, [orders, statusTab]);

    const getStatusBadge = (status) => {
        switch (status) {
            case "pending_payment":
                return {
                    text: "Menunggu Pembayaran",
                    color: "bg-amber-100 text-amber-800",
                    icon: CreditCard,
                };
            case "processing":
                return {
                    text: "Sedang Diproses Butik",
                    color: "bg-indigo-100 text-indigo-800",
                    icon: Scissors,
                };
            case "shipped":
                return {
                    text: "Dalam Pengiriman",
                    color: "bg-purple-100 text-purple-800",
                    icon: Truck,
                };
            case "delivered":
                return {
                    text: "Pesanan Tiba",
                    color: "bg-sky-100 text-sky-800",
                    icon: PackageCheck,
                };
            case "completed":
                return {
                    text: "Selesai Diterima",
                    color: "bg-emerald-100 text-emerald-800",
                    icon: CheckCircle2,
                };
            case "disputed":
                return {
                    text: "Sedang Ditinjau Admin",
                    color: "bg-rose-100 text-rose-800",
                    icon: Clock,
                };
            case "cancelled":
                return {
                    text: "Dibatalkan",
                    color: "bg-gray-100 text-gray-700",
                    icon: Clock,
                };
            default:
                return {
                    text: status,
                    color: "bg-gray-100 text-gray-800",
                    icon: Clock,
                };
        }
    };

    const handleCompleteOrder = (orderId) => {
        router.patch(
            route("orders.complete", orderId),
            {},
            { preserveScroll: true },
        );
    };

    const submitMeasurement = (e) => {
        e.preventDefault();
        measurementForm.post(route("measurements.store"), {
            preserveScroll: true,
            onSuccess: () => measurementForm.reset(),
        });
    };

    return (
        <>
            <Head title="Profil & Pesanan Saya — Nusaluxe" />

            <div className="min-h-screen bg-[#FAF8F5] text-[#141414] font-sans selection:bg-[#B89352] selection:text-white">
                {/* NAVBAR UTAMA TETAP ADA */}
                <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-xl border-b border-[#E6E0D6]">
                    <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <Link
                                href="/"
                                style={{ fontFamily: "'Oswald', sans-serif" }}
                                className="text-2xl sm:text-3xl tracking-[0.14em] font-bold uppercase text-[#141414]"
                            >
                                NUSALUXE
                            </Link>
                            <span className="hidden sm:inline-block h-5 w-px bg-[#DFD8CC]" />
                            <span className="hidden sm:inline-block text-xs font-semibold uppercase tracking-[0.14em] text-[#9A7638]">
                                Akun &amp; Pesanan Saya
                            </span>
                        </div>

                        <div className="flex items-center gap-3">
                            <Link
                                href="/"
                                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E2DBD0] px-4 py-2 text-xs font-semibold text-[#141414] hover:border-[#B89352] transition-colors"
                            >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                <span>Kembali Belanja</span>
                            </Link>

                            <Link
                                href="/"
                                className="relative p-2.5 rounded-full bg-white border border-[#E2DBD0] text-[#141414]"
                                title="Keranjang Belanja"
                            >
                                <ShoppingBag className="w-4 h-4" />
                                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#141414] text-white text-[10px] font-bold flex items-center justify-center">
                                    {cartsCount}
                                </span>
                            </Link>
                        </div>
                    </div>
                </header>

                {flash?.success && (
                    <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-5">
                        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3 text-xs font-medium text-emerald-800">
                            {flash.success}
                        </div>
                    </div>
                )}

                <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* KARTU PROFIL KIRI ALA SHOPEE */}
                    <div className="lg:col-span-3 space-y-4">
                        <div className="rounded-3xl bg-white border border-[#E6E0D6] p-5 shadow-2xs">
                            <div className="flex items-center gap-3 pb-4 border-b border-[#F2ECE2]">
                                <div className="w-12 h-12 rounded-full bg-[#141414] text-[#E5C890] flex items-center justify-center font-bold text-lg shrink-0">
                                    {user?.name?.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[#141414] truncate">
                                        {user?.name}
                                    </p>
                                    <p className="text-xs text-[#6E6962] truncate">
                                        {user?.phone || user?.email}
                                    </p>
                                </div>
                            </div>

                            <div className="pt-4 space-y-1.5">
                                <button
                                    type="button"
                                    onClick={() => setActiveSection("profile")}
                                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                                        activeSection === "profile"
                                            ? "bg-[#141414] text-white"
                                            : "text-[#5C5751] hover:bg-[#FAF8F5]"
                                    }`}
                                >
                                    <User className="w-4 h-4 text-[#B89352]" />
                                    <span>Profil Saya</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setActiveSection("orders")}
                                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                                        activeSection === "orders"
                                            ? "bg-[#141414] text-white"
                                            : "text-[#5C5751] hover:bg-[#FAF8F5]"
                                    }`}
                                >
                                    <ShoppingBag className="w-4 h-4 text-[#B89352]" />
                                    <span>Pesanan Saya ({orders.length})</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setActiveSection("measurements")
                                    }
                                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                                        activeSection === "measurements"
                                            ? "bg-[#141414] text-white"
                                            : "text-[#5C5751] hover:bg-[#FAF8F5]"
                                    }`}
                                >
                                    <Ruler className="w-4 h-4 text-[#B89352]" />
                                    <span>
                                        Ukuran Tubuh ({myMeasurements.length})
                                    </span>
                                </button>

                                {myShop && (
                                    <Link
                                        href={route("seller.center")}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#9A7638] hover:bg-[#F4EFE6] transition-colors"
                                    >
                                        <Store className="w-4 h-4" />
                                        <span>Kelola {myShop.name}</span>
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* KONTEN KANAN: STATUS PESANAN ALA SHOPEE */}
                    <div className="lg:col-span-9">
                        {activeSection === "orders" ? (
                            <div className="space-y-5">
                                {/* Tab Status Horizontal Persis Shopee */}
                                <div className="rounded-2xl bg-white border border-[#E6E0D6] p-1.5 flex items-center overflow-x-auto no-scrollbar">
                                    {STATUS_TABS.map((tab) => (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() =>
                                                setStatusTab(tab.key)
                                            }
                                            className={`flex-1 min-w-[120px] py-3 px-4 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                                                statusTab === tab.key
                                                    ? "bg-[#141414] text-[#FAF8F5] shadow-xs"
                                                    : "text-[#5C5751] hover:text-[#141414]"
                                            }`}
                                        >
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>

                                {/* Daftar Kartu Pesanan */}
                                {filteredOrders.length === 0 ? (
                                    <div className="rounded-3xl bg-white border border-[#E6E0D6] p-14 text-center space-y-3">
                                        <ShoppingBag className="w-10 h-10 text-[#B89352] mx-auto opacity-75" />
                                        <p className="text-base font-semibold text-[#141414]">
                                            Belum ada pesanan di tab ini
                                        </p>
                                        <p className="text-xs text-[#6E6962]">
                                            Jelajahi koleksi kebaya, gaun, dan
                                            jas bespoke dari berbagai atelier
                                            Nusaluxe.
                                        </p>
                                        <Link
                                            href="/"
                                            className="inline-block mt-2 rounded-full bg-[#141414] text-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#B89352]"
                                        >
                                            Mulai Belanja
                                        </Link>
                                    </div>
                                ) : activeSection === "profile" ? (
                                    <section className="space-y-5">
                                        <div className="rounded-3xl border border-[#E6E0D6] bg-white p-6 shadow-2xs sm:p-8">
                                            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F2ECE2] pb-5">
                                                <div>
                                                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A7638]">
                                                        Akun Nusaluxe
                                                    </p>
                                                    <h2 className="mt-1 text-xl font-semibold text-[#141414]">
                                                        Profil Saya
                                                    </h2>
                                                    <p className="mt-1 text-xs text-[#6E6962]">
                                                        Identitas akun yang digunakan untuk pesanan dan komunikasi.
                                                    </p>
                                                </div>
                                                <Link
                                                    href={route("profile.edit")}
                                                    className="rounded-full bg-[#141414] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#9A7638]"
                                                >
                                                    Edit profil
                                                </Link>
                                            </div>

                                            <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                                <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F5] p-4">
                                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFE3CD] text-[#8C682F]">
                                                        <User className="h-4 w-4" />
                                                    </span>
                                                    <div>
                                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#777066]">
                                                            Nama
                                                        </p>
                                                        <p className="mt-1 text-sm font-semibold text-[#211F1B]">
                                                            {user?.name || "Belum diisi"}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F5] p-4">
                                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFE3CD] text-[#8C682F]">
                                                        <Mail className="h-4 w-4" />
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#777066]">
                                                            Email
                                                        </p>
                                                        <p className="mt-1 truncate text-sm font-semibold text-[#211F1B]">
                                                            {user?.email || "Belum diisi"}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F5] p-4">
                                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFE3CD] text-[#8C682F]">
                                                        <Phone className="h-4 w-4" />
                                                    </span>
                                                    <div>
                                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#777066]">
                                                            Nomor telepon
                                                        </p>
                                                        <p className="mt-1 text-sm font-semibold text-[#211F1B]">
                                                            {user?.phone || "Belum ditambahkan"}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F5] p-4">
                                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFE3CD] text-[#8C682F]">
                                                        <MapPin className="h-4 w-4" />
                                                    </span>
                                                    <div>
                                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#777066]">
                                                            Alamat pengiriman
                                                        </p>
                                                        <p className="mt-1 text-sm font-semibold text-[#211F1B]">
                                                            Diisi saat checkout
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </section>
                                ) : (
                                    <div className="space-y-4">
                                        {filteredOrders.map((order) => {
                                            const badge = getStatusBadge(
                                                order.status,
                                            );
                                            const BadgeIcon = badge.icon;

                                            return (
                                                <div
                                                    key={order.id}
                                                    className="rounded-3xl bg-white border border-[#E6E0D6] p-5 sm:p-6 shadow-2xs space-y-4"
                                                >
                                                    {/* Header Toko & Status */}
                                                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F2ECE2]">
                                                        <div className="flex items-center gap-2 text-xs">
                                                            <Store className="w-4 h-4 text-[#9A7638]" />
                                                            <span className="font-bold text-[#141414]">
                                                                {order.shop
                                                                    ?.name ||
                                                                    "Atelier Nusaluxe"}
                                                            </span>
                                                            <span className="text-[#8C857B]">
                                                                •{" "}
                                                                {
                                                                    order.order_code
                                                                }
                                                            </span>
                                                        </div>

                                                        <span
                                                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${badge.color}`}
                                                        >
                                                            <BadgeIcon className="w-3.5 h-3.5" />
                                                            {badge.text}
                                                        </span>
                                                    </div>

                                                    {/* Detail Produk */}
                                                    <div className="flex items-start gap-4">
                                                        <img
                                                            src={
                                                                order.product
                                                                    ?.image_url
                                                            }
                                                            alt={
                                                                order.product
                                                                    ?.name
                                                            }
                                                            className="w-20 h-24 rounded-2xl object-cover bg-[#F4EFE6] shrink-0"
                                                        />
                                                        <div className="flex-1 min-w-0">
                                                            <h3 className="text-sm sm:text-base font-semibold text-[#141414]">
                                                                {
                                                                    order
                                                                        .product
                                                                        ?.name
                                                                }
                                                            </h3>
                                                            <p className="text-xs text-[#6E6962] mt-1">
                                                                Varian:{" "}
                                                                {order.order_type ===
                                                                "custom"
                                                                    ? `Jahit Khusus (${order.measurement?.label || "Ukuran Tubuh"})`
                                                                    : `Ukuran Standar (${order.standard_size})`}{" "}
                                                                • Jumlah:{" "}
                                                                <strong>
                                                                    x
                                                                    {order.quantity ||
                                                                        1}
                                                                </strong>
                                                            </p>
                                                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#5C5751]">
                                                                <span className="inline-flex items-center gap-1">
                                                                    <Truck className="w-3.5 h-3.5 text-[#B89352]" />
                                                                    {
                                                                        order.shipping_courier
                                                                    }
                                                                    {order.tracking_number &&
                                                                        ` (Resi: ${order.tracking_number})`}
                                                                </span>
                                                                <span className="inline-flex items-center gap-1">
                                                                    <CreditCard className="w-3.5 h-3.5 text-[#B89352]" />
                                                                    {
                                                                        order.payment_method
                                                                    }
                                                                </span>
                                                            </div>
                                                            <p className="mt-2 text-[10px] leading-4 text-[#6E6962]">
                                                                Pembayaran
                                                                dilakukan
                                                                langsung antara
                                                                pembeli dan
                                                                butik. Nusaluxe
                                                                hanya mencatat
                                                                pesanan dan
                                                                komisi platform.
                                                            </p>
                                                            {order.shipping_address && (
                                                                <p className="text-[11px] text-[#76716B] mt-1 inline-flex items-center gap-1">
                                                                    <MapPin className="w-3 h-3 shrink-0" />
                                                                    {
                                                                        order.shipping_address
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Footer Total & Tombol Aksi */}
                                                    <div className="pt-3 border-t border-[#F2ECE2] flex flex-wrap items-center justify-between gap-3">
                                                        <div>
                                                            <span className="text-xs text-[#6E6962]">
                                                                Total
                                                                Pesanan:{" "}
                                                            </span>
                                                            <span className="text-base font-bold text-[#9A7638]">
                                                                Rp{" "}
                                                                {Number(
                                                                    order.total_amount,
                                                                ).toLocaleString(
                                                                    "id-ID",
                                                                )}
                                                            </span>
                                                        </div>

                                                        <div className="flex items-center gap-2">
                                                            {order.status ===
                                                                "delivered" && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleCompleteOrder(
                                                                            order.id,
                                                                        )
                                                                    }
                                                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-emerald-700 transition-colors"
                                                                >
                                                                    <PackageCheck className="w-4 h-4" />
                                                                    <span>
                                                                        Pesanan
                                                                        Diterima
                                                                    </span>
                                                                </button>
                                                            )}
                                                            <Link
                                                                href="/"
                                                                className="rounded-full border border-[#DFD7CC] px-4 py-2 text-xs font-semibold text-[#141414] hover:border-[#141414]"
                                                            >
                                                                Beli Lagi
                                                            </Link>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* BAGIAN PROFIL UKURAN TUBUH */
                            <div className="space-y-6">
                                <form
                                    onSubmit={submitMeasurement}
                                    className="rounded-3xl bg-white border border-[#E6E0D6] p-6 space-y-4"
                                >
                                    <h3 className="text-base font-semibold text-[#141414]">
                                        Tambah Profil Ukuran Tubuh (cm)
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="sm:col-span-2">
                                            <label className="block text-[10px] font-semibold uppercase text-[#5C5751] mb-1">
                                                Nama Profil Ukuran
                                            </label>
                                            <input
                                                type="text"
                                                value={
                                                    measurementForm.data.label
                                                }
                                                onChange={(e) =>
                                                    measurementForm.setData(
                                                        "label",
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-xl border border-[#DED7CC] px-4 py-2 text-sm"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-semibold uppercase text-[#5C5751] mb-1">
                                                Lingkar Dada (cm)
                                            </label>
                                            <input
                                                type="number"
                                                step="0.5"
                                                value={
                                                    measurementForm.data.chest
                                                }
                                                onChange={(e) =>
                                                    measurementForm.setData(
                                                        "chest",
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-xl border border-[#DED7CC] px-4 py-2 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-semibold uppercase text-[#5C5751] mb-1">
                                                Lingkar Pinggang (cm)
                                            </label>
                                            <input
                                                type="number"
                                                step="0.5"
                                                value={
                                                    measurementForm.data.waist
                                                }
                                                onChange={(e) =>
                                                    measurementForm.setData(
                                                        "waist",
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-xl border border-[#DED7CC] px-4 py-2 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-semibold uppercase text-[#5C5751] mb-1">
                                                Lingkar Pinggul (cm)
                                            </label>
                                            <input
                                                type="number"
                                                step="0.5"
                                                value={
                                                    measurementForm.data.hips
                                                }
                                                onChange={(e) =>
                                                    measurementForm.setData(
                                                        "hips",
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-xl border border-[#DED7CC] px-4 py-2 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-semibold uppercase text-[#5C5751] mb-1">
                                                Lebar Bahu (cm)
                                            </label>
                                            <input
                                                type="number"
                                                step="0.5"
                                                value={
                                                    measurementForm.data
                                                        .shoulder
                                                }
                                                onChange={(e) =>
                                                    measurementForm.setData(
                                                        "shoulder",
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-xl border border-[#DED7CC] px-4 py-2 text-sm"
                                            />
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={measurementForm.processing}
                                        className="rounded-full bg-[#141414] text-white px-6 py-3 text-xs font-semibold uppercase tracking-wider hover:bg-[#B89352]"
                                    >
                                        Simpan Profil Ukuran
                                    </button>
                                </form>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {myMeasurements.map((m) => (
                                        <div
                                            key={m.id}
                                            className="rounded-2xl bg-white border border-[#E6E0D6] p-5 space-y-1"
                                        >
                                            <p className="text-sm font-bold text-[#141414]">
                                                {m.label}
                                            </p>
                                            <p className="text-xs text-[#5C5751]">
                                                Dada: {m.chest || "-"} cm •
                                                Pinggang: {m.waist || "-"} cm •
                                                Pinggul: {m.hips || "-"} cm •
                                                Bahu: {m.shoulder || "-"} cm
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </>
    );
}
