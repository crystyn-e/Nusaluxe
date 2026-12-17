import React from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import NusaluxeDashboardLayout from "@/Layouts/NusaluxeDashboardLayout";
import {
    ShoppingBag,
    Ruler,
    Store,
    ShieldCheck,
    Clock,
    CheckCircle2,
    Plus,
    ArrowUpRight,
    Sparkles,
    Wallet,
    Package,
} from "lucide-react";

export default function Dashboard({ buyerData, sellerData, adminData }) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const role = user?.role || "buyer";
    const shop = sellerData?.shop;

    const handleVerifyShop = (shopId) => {
        router.patch(
            route("admin.shops.verify", shopId),
            {},
            { preserveScroll: true },
        );
    };

    return (
        <NusaluxeDashboardLayout
            title={`Selamat datang, ${user?.name}`}
            subtitle="Pusat kendali pesanan bespoke, ukuran tubuh, dan aktivitas atelier Nusaluxe."
        >
            <Head title="Dashboard — Nusaluxe" />

            <div className="max-w-6xl space-y-8">
                {/* BANNER STATUS ATELIER (Khusus Penjual) */}
                {role === "seller" && shop && (
                    <div
                        className={`rounded-3xl p-6 sm:p-7 border flex flex-col sm:flex-row sm:items-center justify-between gap-5 ${
                            shop.is_verified
                                ? "bg-gradient-to-r from-[#F4EDE1] to-[#FAF8F5] border-[#DFD3BE]"
                                : "bg-amber-50/80 border-amber-200"
                        }`}
                    >
                        <div className="flex items-start gap-4">
                            <div
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                                    shop.is_verified
                                        ? "bg-[#141414] text-[#B89352]"
                                        : "bg-amber-100 text-amber-700"
                                }`}
                            >
                                {shop.is_verified ? (
                                    <CheckCircle2 className="w-6 h-6" />
                                ) : (
                                    <Clock className="w-6 h-6" />
                                )}
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-lg font-semibold text-[#141414]">
                                        {shop.name}
                                    </h2>
                                    <span
                                        className={`rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] ${
                                            shop.is_verified
                                                ? "bg-emerald-100 text-emerald-800"
                                                : "bg-amber-200/80 text-amber-900"
                                        }`}
                                    >
                                        {shop.is_verified
                                            ? "Terverifikasi Kurator"
                                            : "Menunggu Kurasi"}
                                    </span>
                                </div>
                                <p className="text-xs sm:text-sm text-[#5C5751] mt-1 max-w-2xl">
                                    {shop.is_verified
                                        ? `Atelier Anda di ${shop.city_name} sudah aktif. Anda bebas mengunggah koleksi siap pakai maupun menerima jahitan bespoke.`
                                        : `Pengajuan atelier Anda di ${shop.city_name} sedang ditinjau oleh tim kurator Nusaluxe. Setelah disetujui, etalase Anda akan tampil ke publik.`}
                                </p>
                            </div>
                        </div>

                        {shop.is_verified && (
                            <button
                                type="button"
                                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#141414] text-white px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#B89352] transition-colors shrink-0"
                            >
                                <Plus className="w-4 h-4" />
                                <span>Tambah Karya</span>
                            </button>
                        )}
                    </div>
                )}

                {/* PANEL ADMIN KURATOR: Persetujuan Atelier Baru */}
                {role === "admin" && adminData && (
                    <section className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B89352]">
                                    Kurasi Mitra
                                </span>
                                <h2 className="text-xl font-semibold text-[#141414]">
                                    Pengajuan Atelier Menunggu Persetujuan
                                </h2>
                            </div>
                            <span className="rounded-full bg-[#EFEAE1] px-3.5 py-1 text-xs font-semibold text-[#141414]">
                                {adminData.pendingShops.length} Antrean
                            </span>
                        </div>

                        {adminData.pendingShops.length === 0 ? (
                            <div className="rounded-2xl bg-white border border-[#ECE5DA] p-8 text-center">
                                <ShieldCheck className="w-8 h-8 text-[#B89352] mx-auto mb-2" />
                                <p className="text-sm font-semibold text-[#141414]">
                                    Semua pengajuan atelier telah dikurasi
                                </p>
                                <p className="text-xs text-[#6E6962] mt-1">
                                    Saat ini ada {adminData.verifiedShopsCount}{" "}
                                    atelier aktif di Nusaluxe.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {adminData.pendingShops.map((pendingShop) => (
                                    <div
                                        key={pendingShop.id}
                                        className="rounded-2xl bg-white border border-[#ECE5DA] p-5 shadow-2xs flex flex-col justify-between gap-4"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <h3 className="text-base font-semibold text-[#141414]">
                                                    {pendingShop.name}
                                                </h3>
                                                <span className="rounded-full bg-[#F6F1E8] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9A7638]">
                                                    {pendingShop.city_name}
                                                </span>
                                            </div>
                                            <p className="text-xs text-[#6E6962] mt-1">
                                                Pemilik:{" "}
                                                <strong>
                                                    {pendingShop.user?.name}
                                                </strong>{" "}
                                                ({pendingShop.user?.email})
                                            </p>
                                            {pendingShop.user?.phone && (
                                                <p className="text-xs text-[#6E6962]">
                                                    WhatsApp:{" "}
                                                    {pendingShop.user.phone}
                                                </p>
                                            )}
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleVerifyShop(pendingShop.id)
                                            }
                                            className="w-full rounded-xl bg-[#141414] text-white py-2.5 px-4 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#B89352] transition-colors flex items-center justify-center gap-2"
                                        >
                                            <CheckCircle2 className="w-4 h-4" />
                                            <span>
                                                Setujui &amp; Aktifkan Atelier
                                            </span>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {/* KARTU STATISTIK RINGKAS */}
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {role === "seller" ? (
                        <>
                            <div className="rounded-2xl bg-white border border-[#ECE5DA] p-6 shadow-2xs">
                                <div className="w-10 h-10 rounded-xl bg-[#F6F1E8] text-[#B89352] flex items-center justify-center mb-4">
                                    <Package className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-medium text-[#6E6962]">
                                    Koleksi Busana Aktif
                                </p>
                                <p className="text-2xl font-semibold text-[#141414] mt-1">
                                    {sellerData?.productsCount ?? 0} Karya
                                </p>
                            </div>

                            <div className="rounded-2xl bg-white border border-[#ECE5DA] p-6 shadow-2xs">
                                <div className="w-10 h-10 rounded-xl bg-[#F6F1E8] text-[#B89352] flex items-center justify-center mb-4">
                                    <ShoppingBag className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-medium text-[#6E6962]">
                                    Pesanan Dalam Pengerjaan
                                </p>
                                <p className="text-2xl font-semibold text-[#141414] mt-1">
                                    {sellerData?.pendingOrdersCount ?? 0}{" "}
                                    Pesanan
                                </p>
                            </div>

                            <div className="rounded-2xl bg-white border border-[#ECE5DA] p-6 shadow-2xs">
                                <div className="w-10 h-10 rounded-xl bg-[#F6F1E8] text-[#B89352] flex items-center justify-center mb-4">
                                    <Wallet className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-medium text-[#6E6962]">
                                    Dana Rekber Selesai
                                </p>
                                <p className="text-2xl font-semibold text-[#141414] mt-1">
                                    Rp{" "}
                                    {(
                                        sellerData?.totalRevenue ?? 0
                                    ).toLocaleString("id-ID")}
                                </p>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="rounded-2xl bg-white border border-[#ECE5DA] p-6 shadow-2xs">
                                <div className="w-10 h-10 rounded-xl bg-[#F6F1E8] text-[#B89352] flex items-center justify-center mb-4">
                                    <ShoppingBag className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-medium text-[#6E6962]">
                                    Pesanan Aktif
                                </p>
                                <p className="text-2xl font-semibold text-[#141414] mt-1">
                                    {buyerData?.activeOrdersCount ?? 0} Pesanan
                                </p>
                            </div>

                            <div className="rounded-2xl bg-white border border-[#ECE5DA] p-6 shadow-2xs">
                                <div className="w-10 h-10 rounded-xl bg-[#F6F1E8] text-[#B89352] flex items-center justify-center mb-4">
                                    <Ruler className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-medium text-[#6E6962]">
                                    Profil Ukuran Tubuh
                                </p>
                                <p className="text-2xl font-semibold text-[#141414] mt-1">
                                    {buyerData?.measurementsCount ?? 0} Profil
                                </p>
                            </div>

                            <div className="rounded-2xl bg-gradient-to-br from-[#F4EDE1] to-[#EAE0CF] border border-[#E0D4BE] p-6 flex flex-col justify-between">
                                <div>
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A7638]">
                                        <Sparkles className="w-3 h-3" />
                                        Jahitan Presisi
                                    </span>
                                    <h3 className="text-base font-semibold text-[#141414] mt-1">
                                        Simpan Ukuran Tubuh Anda
                                    </h3>
                                    <p className="text-xs text-[#5C5751] mt-1">
                                        Memudahkan pemesanan kebaya, gaun,
                                        maupun jas tanpa ukur ulang.
                                    </p>
                                </div>
                                <Link
                                    href="#ukuran-tubuh"
                                    className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#141414] hover:text-[#9A7638]"
                                >
                                    <span>Atur Profil Ukuran</span>
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </>
                    )}
                </section>
            </div>
        </NusaluxeDashboardLayout>
    );
}
