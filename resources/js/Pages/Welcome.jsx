import React, { useState, useEffect } from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import { motion, AnimatePresence } from "framer-motion";
import {
    ShoppingBag,
    User,
    LogOut,
    ArrowUpRight,
    ShieldCheck,
    Ruler,
    ChevronDown,
    Store,
} from "lucide-react";
import Katalog from "./Katalog";

// Data 5 Model Hero Editorial
const HERO_MODELS = [
    {
        id: "hero-4",
        code: "LOOK 01",
        src: "/images/hero-4.png",
        fallback: "/images/hero-4.jpg",
        title: "Setelan Pria Nusantara I",
        subtitle: "Tailored Wool & Tenun Kontemporer",
        heightClass: "h-[375px] sm:h-[460px] lg:h-[510px] xl:h-[560px]",
        positionClass: "z-10 -mr-[44px] sm:-mr-[56px] xl:-mr-[64px]",
        centerOffsetX: 255,
    },
    {
        id: "hero-3",
        code: "LOOK 02",
        src: "/images/hero-3.png",
        fallback: "/images/hero-3.jpg",
        title: "Asymmetric Saffron Leather",
        subtitle: "Structured Drape & Modern Cut",
        heightClass: "h-[375px] sm:h-[460px] lg:h-[510px] xl:h-[560px]",
        positionClass: "z-20 -mr-[78px] sm:-mr-[100px] xl:-mr-[118px]",
        centerOffsetX: 135,
    },
    {
        id: "hero-2",
        code: "LOOK 03",
        src: "/images/hero-2.png",
        fallback: "/images/hero-2.jpg",
        title: "Batik Kontemporer Zamrud",
        subtitle: "Tulis Sogan & Pleated Tulle",
        heightClass: "h-[310px] sm:h-[380px] lg:h-[420px] xl:h-[460px]",
        positionClass: "z-30",
        centerOffsetX: 0,
    },
    {
        id: "hero-1",
        code: "LOOK 04",
        src: "/images/hero-1.png",
        fallback: "/images/hero-1.jpg",
        title: "Gaun Celestial Champagne",
        subtitle: "Silk Satin & Hand-Beaded Bustier",
        heightClass: "h-[370px] sm:h-[455px] lg:h-[505px] xl:h-[550px]",
        positionClass: "z-20 -ml-[98px] sm:-ml-[124px] xl:-ml-[148px]",
        centerOffsetX: -135,
    },
    {
        id: "hero-5",
        code: "LOOK 05",
        src: "/images/hero-5.png",
        fallback: "/images/hero-5.jpg",
        title: "Setelan Pria Nusantara II",
        subtitle: "Obsidian Silk Coat & Wide Trouser",
        heightClass: "h-[365px] sm:h-[445px] lg:h-[495px] xl:h-[545px]",
        positionClass: "z-10 -ml-[112px] sm:-ml-[142px] xl:-ml-[165px]",
        centerOffsetX: -255,
    },
];

const HERO_SEQUENCE = [
    "group",
    "hero-2",
    "hero-3",
    "hero-1",
    "hero-4",
    "hero-5",
];

export default function Welcome({
    products = [],
    myShop = null,
    myMeasurements = [],
    carts = [],
    pendingShops = [],
}) {
    const { auth, flash } = usePage().props;
    const user = auth?.user;

    const [heroSeqIdx, setHeroSeqIdx] = useState(0);
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => {
            setHeroSeqIdx((prev) => (prev + 1) % HERO_SEQUENCE.length);
        }, 2300);
        return () => clearInterval(timer);
    }, []);

    const currentHeroStage = HERO_SEQUENCE[heroSeqIdx];
    const spotlightModel =
        HERO_MODELS.find((m) => m.id === currentHeroStage) || null;

    const totalCartBadge = carts.reduce(
        (acc, item) => acc + Number(item.quantity || 1),
        0,
    );

    const handleVerifyShop = (shopId) => {
        router.patch(
            route("admin.shops.verify", shopId),
            {},
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Nusaluxe — Kurasi Busana & Panduan Ukuran Presisi" />

            <div
                style={{
                    fontFamily:
                        "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
                }}
                className="min-h-screen bg-white text-[#141414] selection:bg-[#B89352] selection:text-white"
            >
                {/* NAVBAR UTAMA */}
                <header className="sticky top-0 z-40 border-b border-[#EEEEEE] bg-white">
                    <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-10 xl:px-14 h-20 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-6">
                            <Link
                                href="/"
                                style={{ fontFamily: "'Oswald', sans-serif" }}
                                className="text-2xl sm:text-3xl tracking-[0.14em] font-bold uppercase text-[#141414] shrink-0"
                            >
                                NUSALUXE
                            </Link>

                            <a
                                href="#katalog"
                                className="hidden md:inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#141414] hover:text-[#B89352] transition-colors"
                            >
                                <span>Katalog</span>
                            </a>
                        </div>

                        {/* Kanan Navbar */}
                        <div className="flex items-center gap-2.5 sm:gap-3">
                            {user ? (
                                myShop ? (
                                    <Link
                                        href={route("seller.center")}
                                        className="inline-flex items-center gap-1.5 rounded-full bg-white/85 border border-[#DFD5C5] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#9A7638] hover:border-[#B89352] transition-colors"
                                    >
                                        <Store className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">
                                            Seller Centre
                                        </span>
                                    </Link>
                                ) : user.role === "buyer" ? (
                                    <Link
                                        href={route("seller.shops.create")}
                                        className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/85 border border-[#DFD5C5] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#9A7638] hover:border-[#B89352] transition-colors"
                                    >
                                        <Store className="w-3.5 h-3.5" />
                                        <span>Buka Butik</span>
                                    </Link>
                                ) : null
                            ) : (
                                <Link
                                    href={route("register", { role: "seller" })}
                                    className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/85 border border-[#DFD5C5] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#9A7638] hover:border-[#B89352] transition-colors"
                                >
                                    <Store className="w-3.5 h-3.5" />
                                    <span>Jadi Mitra Butik</span>
                                </Link>
                            )}

                            {/* Tombol Keranjang */}
                            <button
                                type="button"
                                onClick={() =>
                                    router.visit(
                                        user
                                            ? route("cart.index")
                                            : route("login"),
                                    )
                                }
                                className="relative p-2.5 rounded-full bg-white/90 border border-[#DFD6C7] text-[#141414] hover:border-[#B89352] transition-colors"
                                title="Keranjang & Checkout"
                            >
                                <ShoppingBag className="w-4 h-4" />
                                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#141414] text-[#FAF8F5] text-[10px] font-bold flex items-center justify-center">
                                    {totalCartBadge}
                                </span>
                            </button>

                            {/* Profil Akun */}
                            {user ? (
                                <div className="relative flex items-center gap-1.5">
                                    <Link
                                        href={route("akun.index")}
                                        className="inline-flex items-center gap-2 rounded-full bg-[#141414] text-[#FAF8F5] px-4 py-2 text-xs font-semibold hover:bg-[#B89352] transition-colors"
                                    >
                                        <User className="w-3.5 h-3.5 text-[#E5C890]" />
                                        <span className="max-w-[100px] truncate">
                                            {user.name.split(" ")[0]}
                                        </span>
                                    </Link>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setAccountMenuOpen(!accountMenuOpen)
                                        }
                                        className="p-2 rounded-full bg-white/90 border border-[#DFD6C7] text-[#141414] hover:border-[#B89352]"
                                        title="Menu Akun"
                                    >
                                        <ChevronDown className="w-3.5 h-3.5" />
                                    </button>

                                    {accountMenuOpen && (
                                        <div
                                            onMouseLeave={() =>
                                                setAccountMenuOpen(false)
                                            }
                                            className="absolute right-0 top-12 w-60 rounded-2xl bg-white border border-[#E6E0D6] shadow-[0_18px_40px_rgba(20,20,20,0.12)] p-2 z-50"
                                        >
                                            <div className="px-3.5 py-2 border-b border-[#F0EAE0]">
                                                <p className="text-xs font-semibold text-[#141414] truncate">
                                                    {user.name}
                                                </p>
                                                <p className="text-[11px] text-[#6E6962] truncate">
                                                    {user.email}
                                                </p>
                                            </div>

                                            <div className="py-1.5 space-y-0.5">
                                                <Link
                                                    href={route("akun.index")}
                                                    className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#141414] hover:bg-[#FAF8F5]"
                                                >
                                                    <ShoppingBag className="w-3.5 h-3.5 text-[#B89352]" />
                                                    <span>
                                                        Profil &amp; Status
                                                        Pesanan
                                                    </span>
                                                </Link>
                                                {myShop && (
                                                    <Link
                                                        href={route(
                                                            "seller.center",
                                                        )}
                                                        onClick={() =>
                                                            setAccountMenuOpen(
                                                                false,
                                                            )
                                                        }
                                                        className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#141414] hover:bg-[#FAF8F5]"
                                                    >
                                                        <Store className="w-3.5 h-3.5 text-[#B89352]" />
                                                        <span>
                                                            Seller Centre
                                                        </span>
                                                    </Link>
                                                )}
                                                <Link
                                                    href={route("akun.index")}
                                                    className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#141414] hover:bg-[#FAF8F5]"
                                                >
                                                    <Ruler className="w-3.5 h-3.5 text-[#B89352]" />
                                                    <span>
                                                        Catatan Ukuran Badan (
                                                        {myMeasurements.length})
                                                    </span>
                                                </Link>
                                            </div>

                                            <div className="pt-1 border-t border-[#F0EAE0]">
                                                <Link
                                                    href={route("logout")}
                                                    method="post"
                                                    as="button"
                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors"
                                                >
                                                    <LogOut className="w-3.5 h-3.5" />
                                                    <span>Keluar Akun</span>
                                                </Link>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <Link
                                        href={route("login")}
                                        className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#141414] hover:text-[#B89352]"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href={route("register")}
                                        className="rounded-full bg-[#141414] text-[#FAF8F5] px-4 sm:px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] hover:bg-[#B89352]"
                                    >
                                        Daftar
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {flash?.success && (
                    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 xl:px-14 pt-4">
                        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3 text-xs font-medium text-emerald-800">
                            {flash.success}
                        </div>
                    </div>
                )}

                {/* BANNER KURASI ADMIN */}
                {user?.role === "admin" && pendingShops.length > 0 && (
                    <section className="max-w-[1440px] mx-auto px-5 sm:px-10 xl:px-14 pt-6">
                        <div className="rounded-3xl bg-[#EFE6D6] border border-[#DFD4C0] p-5 sm:p-6">
                            <div className="flex items-center gap-2 mb-4">
                                <ShieldCheck className="w-5 h-5 text-[#9A7638]" />
                                <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[#141414]">
                                    Kurasi Butik Baru ({pendingShops.length})
                                </h2>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {pendingShops.map((shop) => (
                                    <div
                                        key={shop.id}
                                        className="rounded-2xl bg-white p-4 border border-[#E6E0D6] flex items-center justify-between gap-3"
                                    >
                                        <div>
                                            <p className="text-sm font-semibold text-[#141414]">
                                                {shop.name}
                                            </p>
                                            <p className="text-xs text-[#6E6962]">
                                                {shop.city_name} •{" "}
                                                {shop.user?.name}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleVerifyShop(shop.id)
                                            }
                                            className="rounded-full bg-[#141414] text-white px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#B89352]"
                                        >
                                            Setujui
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                {/* HERO EDITORIAL FULL-SCREEN */}
                <section className="relative min-h-[calc(100vh-5rem)] bg-gradient-to-b from-[#F4EDE1] via-[#F2E9DA] to-[#FAF8F5] flex flex-col justify-between overflow-hidden">
                    <div
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[920px] h-[580px] rounded-full pointer-events-none opacity-85"
                        style={{
                            background:
                                "radial-gradient(circle, rgba(255,255,255,0.88) 0%, rgba(184,147,82,0.18) 48%, transparent 74%)",
                        }}
                    />

                    <div
                        className="absolute inset-0 pointer-events-none opacity-40"
                        style={{
                            backgroundImage:
                                "linear-gradient(to right, rgba(215,204,187,0.7) 1px, transparent 1px), linear-gradient(to bottom, rgba(215,204,187,0.7) 1px, transparent 1px)",
                            backgroundSize: "33.33% 50%",
                            maskImage:
                                "linear-gradient(to bottom, black 60%, transparent 100%)",
                            WebkitMaskImage:
                                "linear-gradient(to bottom, black 60%, transparent 100%)",
                        }}
                    />

                    <div className="relative z-10 flex-1 w-full max-w-[1480px] mx-auto px-5 sm:px-8 xl:px-12 pt-6 sm:pt-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-2">
                        {/* Kiri: ruang - gaya */}
                        <div className="lg:col-span-3 xl:col-span-3 flex flex-col justify-between h-full py-6 lg:py-16 z-30">
                            <div className="space-y-4">
                                <span
                                    style={{
                                        fontFamily:
                                            "'Space Grotesk', sans-serif",
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur-md border border-white px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.16em] uppercase text-[#9A7638]"
                                >
                                    // KURASI BUSANA
                                </span>
                                <h1
                                    style={{
                                        fontFamily:
                                            "'Plus Jakarta Sans', sans-serif",
                                        letterSpacing: "-0.045em",
                                    }}
                                    className="text-5xl sm:text-6xl xl:text-[72px] font-medium leading-[0.96] text-[#141414]"
                                >
                                    ruang{" "}
                                    <span className="block text-[#B89352]">
                                        - gaya
                                    </span>
                                </h1>
                                <div className="pt-2">
                                    <a
                                        href="#katalog"
                                        className="inline-flex items-center gap-2.5 rounded-full bg-[#141414] text-white px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] shadow-[0_12px_28px_-8px_rgba(20,20,20,0.35)] hover:bg-[#B89352] transition-all"
                                    >
                                        <span>Jelajahi Katalog</span>
                                        <ArrowUpRight className="w-4 h-4" />
                                    </a>
                                </div>
                            </div>

                            <p
                                style={{
                                    fontFamily: "'Space Grotesk', sans-serif",
                                }}
                                className="hidden lg:block text-[11px] font-medium tracking-[0.06em] text-[#76716B]"
                            >
                                / Koleksi Kurasi 2026
                            </p>
                        </div>

                        {/* Tengah: 5 Model Koreografi Otomatis */}
                        <div className="relative lg:col-span-6 xl:col-span-6 flex flex-nowrap items-end justify-center self-end overflow-visible lg:translate-x-4 xl:translate-x-7">
                            {HERO_MODELS.map((model, idx) => {
                                const isGroupMode =
                                    currentHeroStage === "group";
                                const isSpotlight =
                                    currentHeroStage === model.id;

                                return (
                                    <motion.div
                                        key={model.id}
                                        onClick={() =>
                                            setHeroSeqIdx(
                                                isSpotlight
                                                    ? 0
                                                    : HERO_SEQUENCE.findIndex(
                                                          (seq) =>
                                                              seq === model.id,
                                                      ),
                                            )
                                        }
                                        initial={{ opacity: 0, y: 26 }}
                                        animate={{
                                            opacity: isGroupMode
                                                ? 1
                                                : isSpotlight
                                                  ? 1
                                                  : 0.22,
                                            y: 0,
                                            x: isSpotlight
                                                ? model.centerOffsetX
                                                : 0,
                                            scale: isSpotlight
                                                ? 1.08
                                                : isGroupMode
                                                  ? 1
                                                  : 0.92,
                                            filter:
                                                isGroupMode || isSpotlight
                                                    ? "blur(0px)"
                                                    : "blur(1.5px)",
                                        }}
                                        transition={{
                                            duration: 0.85,
                                            delay: isGroupMode ? idx * 0.04 : 0,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                        style={{
                                            zIndex: isSpotlight
                                                ? 45
                                                : undefined,
                                        }}
                                        className={`relative cursor-pointer flex flex-col items-center justify-end shrink-0 ${model.positionClass}`}
                                    >
                                        <img
                                            src={model.src}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src =
                                                    model.fallback;
                                            }}
                                            alt={model.title}
                                            className={`${model.heightClass} w-auto object-contain object-bottom select-none drop-shadow-[0_22px_26px_rgba(20,20,20,0.2)]`}
                                        />
                                    </motion.div>
                                );
                            })}

                            {/* Kartu Label Mengambang */}
                            <AnimatePresence>
                                {spotlightModel && (
                                    <motion.div
                                        key={spotlightModel.id}
                                        initial={{
                                            opacity: 0,
                                            y: 14,
                                            scale: 0.95,
                                        }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{
                                            opacity: 0,
                                            y: 10,
                                            scale: 0.95,
                                        }}
                                        transition={{ duration: 0.45 }}
                                        className="absolute bottom-14 sm:bottom-20 left-1/2 -translate-x-1/2 z-50 rounded-2xl bg-white/92 backdrop-blur-md border border-[#E6DFD3] px-5 py-3 shadow-[0_18px_38px_rgba(20,20,20,0.16)] text-center min-w-[230px]"
                                    >
                                        <span
                                            style={{
                                                fontFamily:
                                                    "'Space Grotesk', sans-serif",
                                            }}
                                            className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#9A7638]"
                                        >
                                            {spotlightModel.code} • NUSALUXE
                                        </span>
                                        <p className="text-xs sm:text-sm font-bold text-[#141414] mt-0.5">
                                            {spotlightModel.title}
                                        </p>
                                        <p className="text-[11px] text-[#6E6962]">
                                            {spotlightModel.subtitle}
                                        </p>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Indikator Navigasi Koreografi */}
                            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur-md border border-white px-3 py-1.5 shadow-xs">
                                {HERO_SEQUENCE.map((seq, i) => (
                                    <button
                                        key={seq}
                                        type="button"
                                        onClick={() => setHeroSeqIdx(i)}
                                        title={
                                            seq === "group"
                                                ? "Formasi Berlima"
                                                : `Sorotan ${seq}`
                                        }
                                        className={`h-1.5 rounded-full transition-all duration-300 ${
                                            heroSeqIdx === i
                                                ? "w-5 bg-[#141414]"
                                                : "w-1.5 bg-[#B89352]/40 hover:bg-[#B89352]"
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Kanan: hadir - presisi */}
                        <div className="hidden lg:flex lg:col-span-3 xl:col-span-3 flex-col items-end justify-between h-full text-right py-16 z-30">
                            <span
                                style={{
                                    fontFamily: "'Space Grotesk', sans-serif",
                                }}
                                className="inline-flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur-md border border-white px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.16em] uppercase text-[#9A7638]"
                            >
                                // PANDUAN UKURAN
                            </span>

                            <h2
                                style={{
                                    fontFamily:
                                        "'Plus Jakarta Sans', sans-serif",
                                    letterSpacing: "-0.045em",
                                }}
                                className="text-5xl sm:text-6xl xl:text-[72px] font-medium leading-[0.96] text-[#141414]"
                            >
                                hadir{" "}
                                <span className="block text-[#B89352]">
                                    - presisi
                                </span>
                            </h2>

                            <div className="space-y-0.5">
                                <p
                                    style={{
                                        fontFamily:
                                            "'Plus Jakarta Sans', sans-serif",
                                        letterSpacing: "-0.03em",
                                    }}
                                    className="text-3xl font-medium text-[#141414]"
                                >
                                    100%
                                </p>
                                <p
                                    style={{
                                        fontFamily:
                                            "'Space Grotesk', sans-serif",
                                    }}
                                    className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[#76716B]"
                                >
                                    READY-TO-WEAR &amp; SIZE CHART
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Lengkungan Gelombang Organik Bawah */}
                    <div className="relative z-40 w-full overflow-hidden leading-none -mt-8 sm:-mt-12 pointer-events-none">
                        <svg
                            viewBox="0 0 1440 110"
                            preserveAspectRatio="none"
                            className="w-full h-14 sm:h-24"
                        >
                            <path
                                d="M0,36 C320,98 620,6 960,56 C1180,88 1330,48 1440,28 L1440,110 L0,110 Z"
                                fill="#FAF8F5"
                                fillOpacity="0.55"
                            />
                            <path
                                d="M0,58 C380,110 740,18 1120,72 C1280,94 1380,68 1440,52 L1440,110 L0,110 Z"
                                fill="#FAF8F5"
                            />
                        </svg>
                    </div>
                </section>

                {/* SECTION KATALOG — HANYA PRODUK ASLI DARI DATABASE */}
                <Katalog
                    products={Array.isArray(products) ? products : []}
                    carts={carts}
                    embedded={true}
                    onCartAdded={() => router.visit(route("cart.index"))}
                />

                <footer className="border-t border-[#E6E0D6] bg-[#F4EFE6] py-8 px-5 sm:px-10 xl:px-14">
                    <div className="w-full max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6E6962]">
                        <span
                            style={{ fontFamily: "'Oswald', sans-serif" }}
                            className="text-xl tracking-[0.14em] font-bold uppercase text-[#141414]"
                        >
                            NUSALUXE
                        </span>
                        <p>
                            © 2026 Nusaluxe Indonesia — Kurasi Adibusana &amp;
                            Panduan Ukuran Presisi.
                        </p>
                    </div>
                </footer>
            </div>
        </>
    );
}
