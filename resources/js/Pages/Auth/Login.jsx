import React, { useEffect, useState } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import { motion } from "framer-motion";
import {
    ArrowLeft,
    Sparkles,
    Eye,
    EyeOff,
    ArrowUpRight,
    ShieldCheck,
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

export default function Login({ status, canResetPassword, isAdmin = false }) {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: "",
        password: "",
        remember: false,
    });

    useEffect(() => {
        return () => {
            reset("password");
        };
    }, []);

    const handleSubmit = (e) => {
        e.preventDefault();
        post(isAdmin ? route("admin.login.submit") : route("login"));
    };

    return (
        <>
            <Head
                title={
                    isAdmin
                        ? "Portal Administrator — Nusaluxe"
                        : "Masuk Akun — Nusaluxe"
                }
            />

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
                                    id="nusaluxeLoginWaveGold"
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
                                    id="nusaluxeLoginWaveCream"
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
                                fill="url(#nusaluxeLoginWaveGold)"
                            />
                            <path
                                d="M 118,0 C 48,185 194,375 130,575 C 74,745 36,885 18,1000 L 200,1000 L 200,0 Z"
                                fill="url(#nusaluxeLoginWaveCream)"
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
                            {isAdmin ? (
                                <>
                                    <ShieldCheck className="w-3 h-3" />
                                    <span>Otoritas &amp; Kurasi Platform</span>
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-3 h-3" />
                                    <span>Atelier &amp; Adibusana Kurasi</span>
                                </>
                            )}
                        </div>
                        <h1 className="mt-2 text-2xl sm:text-[26px] xl:text-[30px] font-semibold leading-[1.15] tracking-[-0.03em] text-[#141414]">
                            {isAdmin ? (
                                <>
                                    Kendali penuh ekosistem{" "}
                                    <span className="block text-[#9A7638]">
                                        kurasi &amp; keuangan Nusaluxe.
                                    </span>
                                </>
                            ) : (
                                <>
                                    Selamat datang kembali{" "}
                                    <span className="block text-[#9A7638]">
                                        di ruang gaya Anda.
                                    </span>
                                </>
                            )}
                        </h1>
                    </div>

                    {/* Panggung Trio Model */}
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

                {/* PANEL KANAN: Formulir Masuk Akun */}
                <div className="relative flex-1 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-10 xl:px-16 bg-[#FAF8F5] overflow-hidden">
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
                        className="relative z-10 w-full max-w-md mx-auto my-auto"
                    >
                        {/* Header Form */}
                        <div className="mb-7">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase text-[#B89352]">
                                {isAdmin && (
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                )}
                                {isAdmin
                                    ? "Portal Khusus Administrator"
                                    : "Akses Anggota & Atelier"}
                            </span>
                            <h2 className="text-3xl sm:text-[36px] font-semibold tracking-[-0.03em] text-[#141414] mt-1">
                                {isAdmin
                                    ? "Admin Command Centre"
                                    : "Masuk ke Nusaluxe"}
                            </h2>
                            <p className="text-xs sm:text-sm text-[#6E6962] mt-1.5">
                                {isAdmin
                                    ? "Masuk menggunakan akun Administrator untuk mengelola verifikasi pembayaran Rekber, kurasi butik, dan laporan komisi."
                                    : "Kelola pesanan busana bespoke, ukuran tubuh, maupun etalase atelier Anda."}
                            </p>
                        </div>

                        {/* Pesan Status */}
                        {status && (
                            <div className="mb-5 rounded-2xl bg-[#F3EDE3] border border-[#DFD4C0] px-4 py-3 text-xs font-medium text-[#7A5B26]">
                                {status}
                            </div>
                        )}

                        {/* Formulir Login */}
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5751] mb-1.5">
                                    {isAdmin
                                        ? "Email Administrator"
                                        : "Alamat Email"}
                                </label>
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData("email", e.target.value)
                                    }
                                    placeholder={
                                        isAdmin
                                            ? "admin@nusaluxe.id"
                                            : "nama@domain.com"
                                    }
                                    autoComplete="username"
                                    autoFocus
                                    className="w-full rounded-xl bg-white border border-[#E2DBD0] px-4 py-3 text-sm text-[#141414] placeholder-[#A8A29E] shadow-2xs focus:border-[#B89352] focus:ring-2 focus:ring-[#B89352]/20 focus:outline-none transition-all"
                                    required
                                />
                                {errors.email && (
                                    <p className="text-xs text-red-600 mt-1.5 font-medium">
                                        {errors.email}
                                    </p>
                                )}
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5751]">
                                        Kata Sandi
                                    </label>
                                    {!isAdmin && canResetPassword && (
                                        <Link
                                            href={route("password.request")}
                                            className="text-[11px] font-medium text-[#9A7638] hover:text-[#141414] transition-colors"
                                        >
                                            Lupa kata sandi?
                                        </Link>
                                    )}
                                </div>
                                <div className="relative">
                                    <input
                                        type={
                                            showPassword ? "text" : "password"
                                        }
                                        value={data.password}
                                        onChange={(e) =>
                                            setData("password", e.target.value)
                                        }
                                        placeholder="Masukkan kata sandi Anda"
                                        autoComplete="current-password"
                                        className="w-full rounded-xl bg-white border border-[#E2DBD0] px-4 py-3 pr-10 text-sm text-[#141414] placeholder-[#A8A29E] shadow-2xs focus:border-[#B89352] focus:ring-2 focus:ring-[#B89352]/20 focus:outline-none transition-all"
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
                                    <p className="text-xs text-red-600 mt-1.5 font-medium">
                                        {errors.password}
                                    </p>
                                )}
                            </div>

                            {/* Ingat Saya */}
                            <div className="flex items-center justify-between">
                                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={data.remember}
                                        onChange={(e) =>
                                            setData(
                                                "remember",
                                                e.target.checked,
                                            )
                                        }
                                        className="rounded border-[#D4CCC0] text-[#141414] focus:ring-[#B89352]"
                                    />
                                    <span className="text-xs text-[#5C5751]">
                                        {isAdmin
                                            ? "Ingat sesi administrator"
                                            : "Ingat sesi masuk saya"}
                                    </span>
                                </label>

                                <span className="inline-flex items-center gap-1 text-[11px] text-[#76716B]">
                                    <ShieldCheck className="w-3.5 h-3.5 text-[#B89352]" />
                                    Enkripsi Aman
                                </span>
                            </div>

                            {/* Tombol Submit Pill Modern */}
                            <div className="pt-1">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full rounded-full bg-[#141414] text-[#FAF8F5] py-3.5 px-6 text-xs font-semibold tracking-[0.16em] uppercase shadow-[0_12px_24px_-8px_rgba(20,20,20,0.4)] hover:bg-[#B89352] hover:shadow-[0_12px_24px_-8px_rgba(184,147,82,0.5)] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    <span>
                                        {processing
                                            ? "Memverifikasi..."
                                            : isAdmin
                                              ? "Masuk Command Centre"
                                              : "Masuk Sekarang"}
                                    </span>
                                    {!processing && (
                                        <ArrowUpRight className="w-4 h-4" />
                                    )}
                                </button>
                            </div>

                            {/* Opsi Daftar Akun Baru (Hanya tampil pada login non-admin) */}
                            {!isAdmin && (
                                <div className="pt-5 border-t border-[#E6E0D6] space-y-3">
                                    <p className="text-center text-xs text-[#6E6962]">
                                        Belum memiliki akun Nusaluxe?
                                    </p>
                                    <div className="grid grid-cols-2 gap-2.5">
                                        <Link
                                            href={route("register", {
                                                role: "buyer",
                                            })}
                                            className="rounded-xl border border-[#DFD7CC] bg-white py-2.5 px-3 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-[#141414] hover:border-[#141414] transition-colors"
                                        >
                                            Daftar Pembeli
                                        </Link>
                                        <Link
                                            href={route("register", {
                                                role: "seller",
                                            })}
                                            className="rounded-xl border border-[#DFD7CC] bg-[#F4EFE6] py-2.5 px-3 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9A7638] hover:border-[#B89352] transition-colors"
                                        >
                                            Buka Atelier
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </form>
                    </motion.div>
                </div>
            </div>
        </>
    );
}
