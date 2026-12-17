import React, { useEffect, useState } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import { motion, AnimatePresence } from "framer-motion";
import {
    ShoppingBag,
    Scissors,
    ShieldCheck,
    ArrowLeft,
    Sparkles,
    Eye,
    EyeOff,
    ArrowUpRight,
    CheckCircle2,
} from "lucide-react";

const AUTH_SHOWCASE_MODELS = [
    {
        id: "hero-3",
        src: "/images/hero-3.png",
        fallback: "/images/hero-3.jpg",
        title: "Setelan Kulit Saffron",
        heightClass: "h-[370px] sm:h-[430px] lg:h-[465px] xl:h-[510px]",
        positionClass: "z-10 -mr-[36px] sm:-mr-[44px] xl:-mr-[52px]",
    },
    {
        id: "hero-2",
        src: "/images/hero-2.png",
        fallback: "/images/hero-2.jpg",
        title: "Batik Kontemporer Zamrud",
        heightClass: "h-[295px] sm:h-[345px] lg:h-[375px] xl:h-[410px]",
        positionClass: "z-20",
    },
    {
        id: "hero-1",
        src: "/images/hero-1.png",
        fallback: "/images/hero-1.jpg",
        title: "Gaun Celestial Champagne",
        heightClass: "h-[355px] sm:h-[410px] lg:h-[445px] xl:h-[485px]",
        positionClass: "z-10 -ml-[62px] sm:-ml-[76px] xl:-ml-[90px]",
    },
];

export default function Register({ defaultRole = "buyer" }) {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        role: defaultRole,
        name: "",
        email: "",
        phone: "",
        password: "",
        password_confirmation: "",
        shop_name: "",
        city_name: "",
    });

    useEffect(() => {
        return () => {
            reset("password", "password_confirmation");
        };
    }, []);

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route("register"));
    };

    const isSeller = data.role === "seller";

    return (
        <>
            <Head title="Daftar Akun — Nusaluxe" />

            <div className="min-h-screen bg-[#FAF8F5] text-[#141414] font-sans flex flex-col lg:flex-row selection:bg-[#B89352] selection:text-white">
                {/* PANEL KIRI: Sticky & Terkunci Sepenuh Layar */}
                <div className="relative lg:w-[49%] xl:w-[50%] lg:h-screen lg:sticky lg:top-0 bg-gradient-to-br from-[#F4EDE1] via-[#EAE0CF] to-[#DFD0B8] flex flex-col justify-between pt-6 px-7 pb-6 sm:pt-8 sm:px-10 sm:pb-6 xl:pt-10 xl:px-12 xl:pb-7 overflow-hidden shrink-0">
                    {/* Elemen Gradasi Organik Latar Atas Kiri */}
                    <div
                        className="absolute -top-24 -left-24 w-[440px] h-[440px] rounded-full pointer-events-none opacity-75"
                        style={{
                            background:
                                "radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(184,147,82,0.18) 55%, transparent 75%)",
                        }}
                    />
                    <div
                        className="absolute bottom-8 left-1/3 -translate-x-1/2 w-[460px] h-[360px] rounded-full pointer-events-none"
                        style={{
                            background:
                                "radial-gradient(circle, rgba(184,147,82,0.28) 0%, rgba(223,208,184,0.1) 60%, transparent 80%)",
                        }}
                    />

                    {/* Lengkungan Gelombang Organik Berlapis (S-Curve Wave Divider) */}
                    <div className="hidden lg:block absolute inset-y-0 right-[-1px] w-[145px] xl:w-[175px] h-full pointer-events-none z-30">
                        <svg
                            viewBox="0 0 200 1000"
                            preserveAspectRatio="none"
                            className="w-full h-full"
                        >
                            <defs>
                                <linearGradient
                                    id="nusaluxeWaveGold"
                                    x1="0%"
                                    y1="0%"
                                    x2="100%"
                                    y2="100%"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="#B89352"
                                        stopOpacity="0.34"
                                    />
                                    <stop
                                        offset="50%"
                                        stopColor="#D7C3A0"
                                        stopOpacity="0.45"
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor="#B89352"
                                        stopOpacity="0.28"
                                    />
                                </linearGradient>
                                <linearGradient
                                    id="nusaluxeWaveCream"
                                    x1="0%"
                                    y1="0%"
                                    x2="100%"
                                    y2="0%"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="#FAF8F5"
                                        stopOpacity="0.58"
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor="#FAF8F5"
                                        stopOpacity="0.88"
                                    />
                                </linearGradient>
                            </defs>

                            <path
                                d="M 92,0 C 18,175 182,360 112,560 C 52,730 15,875 0,1000 L 200,1000 L 200,0 Z"
                                fill="url(#nusaluxeWaveGold)"
                            />
                            <path
                                d="M 118,0 C 48,185 194,375 130,575 C 74,745 36,885 18,1000 L 200,1000 L 200,0 Z"
                                fill="url(#nusaluxeWaveCream)"
                            />
                            <path
                                d="M 142,0 C 78,195 204,385 148,590 C 98,760 58,895 38,1000 L 200,1000 L 200,0 Z"
                                fill="#FAF8F5"
                            />
                        </svg>
                    </div>

                    {/* Header Panel Kiri */}
                    <div className="relative z-40 flex items-center justify-between lg:pr-24">
                        <Link
                            href="/"
                            style={{ fontFamily: "'Oswald', sans-serif" }}
                            className="text-2xl sm:text-3xl tracking-[0.14em] font-bold uppercase text-[#141414]"
                        >
                            NUSALUXE
                        </Link>

                        <Link
                            href="/"
                            className="inline-flex items-center gap-2 rounded-full bg-white/80 backdrop-blur-md border border-white px-4 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase text-[#141414] shadow-xs hover:bg-[#141414] hover:text-white transition-all"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Beranda</span>
                        </Link>
                    </div>

                    {/* Headline Ringkas */}
                    <div className="relative z-40 mt-3 lg:mt-2 lg:pr-24 max-w-md">
                        <div className="inline-flex items-center gap-2 rounded-full bg-white/75 backdrop-blur-md border border-white px-3.5 py-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#9A7638]">
                            <Sparkles className="w-3 h-3" />
                            <span>Atelier &amp; Adibusana Kurasi</span>
                        </div>
                        <h1 className="mt-2 text-2xl sm:text-[26px] xl:text-[30px] font-semibold leading-[1.15] tracking-[-0.03em] text-[#141414]">
                            Ruang gaya modern{" "}
                            <span className="block text-[#9A7638]">
                                dengan jahitan presisi.
                            </span>
                        </h1>
                    </div>

                    {/* Panggung Trio Model: Besar, Rapat & Terangkat Sedikit dari Dasar Layar */}
                    <div className="relative z-20 mt-auto lg:pr-20 flex flex-nowrap items-end justify-center">
                        {AUTH_SHOWCASE_MODELS.map((model, idx) => (
                            <motion.div
                                key={model.id}
                                initial={{ opacity: 0, y: 24 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.7, delay: idx * 0.1 }}
                                className={`relative flex flex-col items-center justify-end shrink-0 ${model.positionClass}`}
                            >
                                <img
                                    src={model.src}
                                    onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src = model.fallback;
                                    }}
                                    alt={model.title}
                                    className={`${model.heightClass} w-auto object-contain object-bottom select-none drop-shadow-[0_18px_24px_rgba(20,20,20,0.22)]`}
                                />
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* PANEL KANAN: Formulir Pendaftaran */}
                <div className="relative flex-1 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-10 xl:px-16 bg-[#FAF8F5] overflow-hidden">
                    {/* Elemen Gelombang Gradasi Champagne di Sudut Kanan Bawah */}
                    <div
                        className="pointer-events-none absolute -bottom-28 -right-28 w-[420px] h-[420px] rounded-full opacity-65"
                        style={{
                            background:
                                "radial-gradient(circle, rgba(184,147,82,0.22) 0%, rgba(234,224,207,0.35) 45%, transparent 72%)",
                        }}
                    />
                    <svg
                        viewBox="0 0 400 400"
                        className="pointer-events-none absolute bottom-0 right-0 w-72 h-72 opacity-50"
                    >
                        <path
                            d="M 400,140 C 310,165 250,245 210,320 C 185,365 140,390 80,400 L 400,400 Z"
                            fill="#EFE6D6"
                        />
                        <path
                            d="M 400,220 C 335,240 285,300 255,355 C 238,385 205,395 165,400 L 400,400 Z"
                            fill="#E6D7BE"
                            fillOpacity="0.65"
                        />
                    </svg>

                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="relative z-10 w-full max-w-lg mx-auto my-auto"
                    >
                        {/* Header Form */}
                        <div className="mb-6">
                            <span className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#B89352]">
                                Keanggotaan Baru
                            </span>
                            <h2 className="text-3xl sm:text-[34px] font-semibold tracking-[-0.03em] text-[#141414] mt-1">
                                Buat Akun Nusaluxe
                            </h2>
                            <p className="text-xs sm:text-sm text-[#6E6962] mt-1">
                                Satu akun untuk berbelanja maupun membuka
                                atelier karya Anda sendiri.
                            </p>
                        </div>

                        {/* Animated Pill Role Switcher */}
                        <div className="relative bg-[#EFEAE1] p-1.5 rounded-2xl grid grid-cols-2 gap-1.5 mb-5">
                            <button
                                type="button"
                                onClick={() => setData("role", "buyer")}
                                className={`relative z-10 py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold tracking-[0.08em] uppercase transition-colors ${
                                    !isSeller
                                        ? "text-white"
                                        : "text-[#5C5751] hover:text-[#141414]"
                                }`}
                            >
                                {!isSeller && (
                                    <motion.div
                                        layoutId="activeRolePill"
                                        transition={{
                                            type: "spring",
                                            stiffness: 400,
                                            damping: 32,
                                        }}
                                        className="absolute inset-0 rounded-xl bg-[#141414] shadow-md -z-10"
                                    />
                                )}
                                <ShoppingBag className="w-3.5 h-3.5 text-[#B89352]" />
                                <span>Pembeli</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setData("role", "seller")}
                                className={`relative z-10 py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold tracking-[0.08em] uppercase transition-colors ${
                                    isSeller
                                        ? "text-white"
                                        : "text-[#5C5751] hover:text-[#141414]"
                                }`}
                            >
                                {isSeller && (
                                    <motion.div
                                        layoutId="activeRolePill"
                                        transition={{
                                            type: "spring",
                                            stiffness: 400,
                                            damping: 32,
                                        }}
                                        className="absolute inset-0 rounded-xl bg-[#141414] shadow-md -z-10"
                                    />
                                )}
                                <Scissors className="w-3.5 h-3.5 text-[#B89352]" />
                                <span>Desainer / Penjahit</span>
                            </button>
                        </div>

                        {/* Info Card Role Aktif */}
                        <div className="mb-5 rounded-2xl bg-white/90 backdrop-blur-xs p-3.5 border border-[#ECE5DA] shadow-[0_6px_20px_-6px_rgba(20,20,20,0.05)] flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-[#F6F1E8] flex items-center justify-center shrink-0 text-[#B89352]">
                                <CheckCircle2 className="w-4 h-4" />
                            </div>
                            <p className="text-xs text-[#4A4641] leading-relaxed">
                                {isSeller ? (
                                    <>
                                        <strong>Akun Mitra Atelier:</strong>{" "}
                                        Bebas menjual koleksi siap pakai, desain
                                        eksklusif, maupun menerima jasa jahit
                                        ukuran khusus—sekaligus tetap bisa
                                        berbelanja.
                                    </>
                                ) : (
                                    <>
                                        <strong>Akun Anggota Pembeli:</strong>{" "}
                                        Pesan busana kurasi &amp; simpan ukuran
                                        tubuh pribadi. Anda tetap dapat membuka
                                        atelier kapan saja nanti.
                                    </>
                                )}
                            </p>
                        </div>

                        {errors.role && (
                            <p className="text-xs text-red-600 mb-3">
                                {errors.role}
                            </p>
                        )}

                        {/* Formulir Input */}
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5751] mb-1.5">
                                        Nama Lengkap
                                    </label>
                                    <input
                                        type="text"
                                        value={data.name}
                                        onChange={(e) =>
                                            setData("name", e.target.value)
                                        }
                                        placeholder="Nadira Putri"
                                        className="w-full rounded-xl bg-white border border-[#E2DBD0] px-4 py-2.5 text-sm text-[#141414] placeholder-[#A8A29E] shadow-2xs focus:border-[#B89352] focus:ring-2 focus:ring-[#B89352]/20 focus:outline-none transition-all"
                                        required
                                    />
                                    {errors.name && (
                                        <p className="text-xs text-red-600 mt-1">
                                            {errors.name}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5751] mb-1.5">
                                        Nomor WhatsApp
                                    </label>
                                    <input
                                        type="tel"
                                        value={data.phone}
                                        onChange={(e) =>
                                            setData("phone", e.target.value)
                                        }
                                        placeholder="0812xxxxxxxx"
                                        className="w-full rounded-xl bg-white border border-[#E2DBD0] px-4 py-2.5 text-sm text-[#141414] placeholder-[#A8A29E] shadow-2xs focus:border-[#B89352] focus:ring-2 focus:ring-[#B89352]/20 focus:outline-none transition-all"
                                        required
                                    />
                                    {errors.phone && (
                                        <p className="text-xs text-red-600 mt-1">
                                            {errors.phone}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5751] mb-1.5">
                                    Alamat Email
                                </label>
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData("email", e.target.value)
                                    }
                                    placeholder="nama@domain.com"
                                    className="w-full rounded-xl bg-white border border-[#E2DBD0] px-4 py-2.5 text-sm text-[#141414] placeholder-[#A8A29E] shadow-2xs focus:border-[#B89352] focus:ring-2 focus:ring-[#B89352]/20 focus:outline-none transition-all"
                                    required
                                />
                                {errors.email && (
                                    <p className="text-xs text-red-600 mt-1">
                                        {errors.email}
                                    </p>
                                )}
                            </div>

                            {/* Bagian Tambahan Atelier */}
                            <AnimatePresence>
                                {isSeller && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.28 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="p-4 rounded-2xl bg-[#F3EDE3]/95 border border-[#E2D8C8] space-y-3 my-1">
                                            <div className="flex items-center justify-between">
                                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A7638]">
                                                    <Sparkles className="w-3.5 h-3.5" />
                                                    Identitas Brand / Atelier
                                                </span>
                                                <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-medium text-[#76716B]">
                                                    Verifikasi Kurator
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5C5751] mb-1">
                                                        Nama Brand / Atelier
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={data.shop_name}
                                                        onChange={(e) =>
                                                            setData(
                                                                "shop_name",
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Contoh: Maison Aurelia"
                                                        className="w-full rounded-xl bg-white border border-[#DED7CC] px-3.5 py-2 text-sm text-[#141414] placeholder-[#A8A29E] focus:border-[#B89352] focus:ring-2 focus:ring-[#B89352]/20 focus:outline-none"
                                                        required={isSeller}
                                                    />
                                                    {errors.shop_name && (
                                                        <p className="text-xs text-red-600 mt-1">
                                                            {errors.shop_name}
                                                        </p>
                                                    )}
                                                </div>

                                                <div>
                                                    <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5C5751] mb-1">
                                                        Kota Domisili
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={data.city_name}
                                                        onChange={(e) =>
                                                            setData(
                                                                "city_name",
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Jakarta / Bandung"
                                                        className="w-full rounded-xl bg-white border border-[#DED7CC] px-3.5 py-2 text-sm text-[#141414] placeholder-[#A8A29E] focus:border-[#B89352] focus:ring-2 focus:ring-[#B89352]/20 focus:outline-none"
                                                        required={isSeller}
                                                    />
                                                    {errors.city_name && (
                                                        <p className="text-xs text-red-600 mt-1">
                                                            {errors.city_name}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <p className="text-[11px] text-[#6E6962] flex items-center gap-1.5">
                                                <ShieldCheck className="w-3.5 h-3.5 text-[#9A7638] shrink-0" />
                                                <span>
                                                    Etalase aktif setelah proses
                                                    kurasi singkat oleh tim
                                                    Nusaluxe.
                                                </span>
                                            </p>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Kata Sandi */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5751] mb-1.5">
                                        Kata Sandi
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={
                                                showPassword
                                                    ? "text"
                                                    : "password"
                                            }
                                            value={data.password}
                                            onChange={(e) =>
                                                setData(
                                                    "password",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Min. 8 karakter"
                                            className="w-full rounded-xl bg-white border border-[#E2DBD0] px-4 py-2.5 pr-10 text-sm text-[#141414] placeholder-[#A8A29E] shadow-2xs focus:border-[#B89352] focus:ring-2 focus:ring-[#B89352]/20 focus:outline-none transition-all"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowPassword(!showPassword)
                                            }
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#76716B] hover:text-[#141414]"
                                            tabIndex={-1}
                                        >
                                            {showPassword ? (
                                                <EyeOff className="w-4 h-4" />
                                            ) : (
                                                <Eye className="w-4 h-4" />
                                            )}
                                        </button>
                                    </div>
                                    {errors.password && (
                                        <p className="text-xs text-red-600 mt-1">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5751] mb-1.5">
                                        Ulangi Kata Sandi
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={
                                                showConfirmPassword
                                                    ? "text"
                                                    : "password"
                                            }
                                            value={data.password_confirmation}
                                            onChange={(e) =>
                                                setData(
                                                    "password_confirmation",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Konfirmasi sandi"
                                            className="w-full rounded-xl bg-white border border-[#E2DBD0] px-4 py-2.5 pr-10 text-sm text-[#141414] placeholder-[#A8A29E] shadow-2xs focus:border-[#B89352] focus:ring-2 focus:ring-[#B89352]/20 focus:outline-none transition-all"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowConfirmPassword(
                                                    !showConfirmPassword,
                                                )
                                            }
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#76716B] hover:text-[#141414]"
                                            tabIndex={-1}
                                        >
                                            {showConfirmPassword ? (
                                                <EyeOff className="w-4 h-4" />
                                            ) : (
                                                <Eye className="w-4 h-4" />
                                            )}
                                        </button>
                                    </div>
                                    {errors.password_confirmation && (
                                        <p className="text-xs text-red-600 mt-1">
                                            {errors.password_confirmation}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Tombol Submit Pill Modern */}
                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full rounded-full bg-[#141414] text-[#FAF8F5] py-3.5 px-6 text-xs font-semibold tracking-[0.16em] uppercase shadow-[0_12px_24px_-8px_rgba(20,20,20,0.4)] hover:bg-[#B89352] hover:shadow-[0_12px_24px_-8px_rgba(184,147,82,0.5)] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    <span>
                                        {processing
                                            ? "Memproses Akun..."
                                            : isSeller
                                              ? "Ajukan Keanggotaan Atelier"
                                              : "Selesaikan Pendaftaran"}
                                    </span>
                                    {!processing && (
                                        <ArrowUpRight className="w-4 h-4" />
                                    )}
                                </button>
                            </div>

                            {/* Footer Link Login */}
                            <div className="pt-2 flex items-center justify-center gap-2 text-xs text-[#6E6962]">
                                <span>Sudah memiliki akun?</span>
                                <Link
                                    href={route("login")}
                                    className="font-semibold text-[#141414] hover:text-[#B89352] transition-colors inline-flex items-center gap-0.5"
                                >
                                    Masuk di sini{" "}
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </form>
                    </motion.div>
                </div>
            </div>
        </>
    );
}
