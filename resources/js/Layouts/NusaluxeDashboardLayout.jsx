import React, { useState } from "react";
import { Link, usePage } from "@inertiajs/react";
import {
    LayoutDashboard,
    ShoppingBag,
    Ruler,
    Store,
    Package,
    ShieldCheck,
    LogOut,
    Menu,
    X,
    ArrowUpRight,
    Sparkles,
} from "lucide-react";

export default function NusaluxeDashboardLayout({ title, subtitle, children }) {
    const { auth, flash } = usePage().props;
    const user = auth?.user;
    const role = user?.role || "buyer";
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const navItems = [
        {
            name: "Ringkasan Utama",
            href: route("dashboard"),
            icon: LayoutDashboard,
            active: route().current("dashboard"),
            roles: ["buyer", "seller", "admin"],
        },
        {
            name: "Pesanan Saya",
            href: "#pesanan",
            icon: ShoppingBag,
            active: false,
            roles: ["buyer", "seller"],
        },
        {
            name: "Ukuran Tubuh",
            href: "#ukuran-tubuh",
            icon: Ruler,
            active: false,
            roles: ["buyer", "seller"],
        },
        {
            name: "Koleksi Atelier",
            href: "#koleksi",
            icon: Package,
            active: false,
            roles: ["seller"],
        },
        {
            name: "Profil Atelier",
            href: "#atelier",
            icon: Store,
            active: false,
            roles: ["seller"],
        },
        {
            name: "Kurasi Atelier",
            href: route("dashboard"),
            icon: ShieldCheck,
            active: false,
            roles: ["admin"],
        },
    ].filter((item) => item.roles.includes(role));

    const roleBadgeLabel =
        role === "admin"
            ? "Admin Kurator"
            : role === "seller"
              ? "Mitra Atelier"
              : "Anggota Pembeli";

    return (
        <div className="min-h-screen bg-[#FAF8F5] text-[#141414] font-sans flex selection:bg-[#B89352] selection:text-white">
            {/* Backdrop Mobile */}
            {sidebarOpen && (
                <div
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 z-40 bg-[#141414]/40 backdrop-blur-xs lg:hidden"
                />
            )}

            {/* SIDEBAR KIRI */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#F4EFE6] border-r border-[#E6DEC8] flex flex-col justify-between transition-transform duration-300 lg:static lg:translate-x-0 ${
                    sidebarOpen ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <div>
                    {/* Brand Header */}
                    <div className="px-7 pt-7 pb-6 flex items-center justify-between border-b border-[#E6DEC8]">
                        <Link
                            href="/"
                            style={{ fontFamily: "'Oswald', sans-serif" }}
                            className="text-2xl tracking-[0.14em] font-bold uppercase text-[#141414]"
                        >
                            NUSALUXE
                        </Link>
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(false)}
                            className="lg:hidden p-1.5 rounded-lg text-[#5C5751] hover:bg-white/70"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Kartu Identitas User */}
                    <div className="px-5 pt-6">
                        <div className="rounded-2xl bg-white/85 border border-white p-4 shadow-2xs">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F1E8] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A7638]">
                                <Sparkles className="w-3 h-3" />
                                {roleBadgeLabel}
                            </span>
                            <p className="mt-2 text-sm font-semibold text-[#141414] truncate">
                                {user?.name}
                            </p>
                            <p className="text-xs text-[#6E6962] truncate">
                                {user?.email}
                            </p>
                        </div>
                    </div>

                    {/* Menu Navigasi */}
                    <nav className="px-4 mt-6 space-y-1.5">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-[0.06em] uppercase transition-all ${
                                        item.active
                                            ? "bg-[#141414] text-white shadow-sm"
                                            : "text-[#5C5751] hover:bg-white/70 hover:text-[#141414]"
                                    }`}
                                >
                                    <Icon
                                        className={`w-4 h-4 ${
                                            item.active
                                                ? "text-[#B89352]"
                                                : "text-[#8C857B]"
                                        }`}
                                    />
                                    <span>{item.name}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                {/* Footer Sidebar */}
                <div className="p-5 border-t border-[#E6DEC8] space-y-2.5">
                    <Link
                        href="/"
                        className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-white/80 border border-white text-xs font-semibold text-[#141414] hover:border-[#B89352] transition-colors"
                    >
                        <span>Lihat Etalase Utama</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#B89352]" />
                    </Link>

                    <Link
                        href={route("logout")}
                        method="post"
                        as="button"
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors"
                    >
                        <LogOut className="w-4 h-4" />
                        <span>Keluar Akun</span>
                    </Link>
                </div>
            </aside>

            {/* KONTEN UTAMA */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Topbar */}
                <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#ECE5DA] px-6 sm:px-10 py-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 rounded-xl bg-white border border-[#E2DBD0] text-[#141414]"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#141414]">
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="text-xs text-[#6E6962] mt-0.5">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>

                    <Link
                        href="/"
                        className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#141414] text-white px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-[#B89352] transition-colors"
                    >
                        <span>Jelajahi Koleksi</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                </header>

                {/* Flash Message */}
                {flash?.success && (
                    <div className="mx-6 sm:mx-10 mt-6 rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3.5 text-xs font-medium text-emerald-800">
                        {flash.success}
                    </div>
                )}

                {/* Isi Halaman */}
                <main className="flex-1 px-6 sm:px-10 py-8">{children}</main>
            </div>
        </div>
    );
}
