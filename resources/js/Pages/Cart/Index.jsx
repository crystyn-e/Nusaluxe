import React, { useEffect, useMemo, useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";

const money = (value) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

function unitPrice(item) {
    const variant = item.product?.variants?.find(
        (option) => option.size_label === item.standard_size,
    );

    return Number(variant?.price ?? item.product?.price ?? 0);
}

export default function CartIndex({ cartItems = [] }) {
    const [selectedIds, setSelectedIds] = useState(cartItems.map((item) => item.id));

    useEffect(() => {
        setSelectedIds(cartItems.map((item) => item.id));
    }, [cartItems]);

    const selectedTotal = useMemo(
        () =>
            cartItems
                .filter((item) => selectedIds.includes(item.id))
                .reduce(
                    (sum, item) => sum + unitPrice(item) * Number(item.quantity),
                    0,
                ),
        [cartItems, selectedIds],
    );

    const totalSelectedQty = useMemo(
        () =>
            cartItems
                .filter((item) => selectedIds.includes(item.id))
                .reduce((sum, item) => sum + Number(item.quantity), 0),
        [cartItems, selectedIds],
    );

    function updateQuantity(item, quantity) {
        router.patch(
            route("cart.update", item.id),
            { quantity },
            { preserveScroll: true },
        );
    }

    function checkout() {
        if (selectedIds.length === 0) {
            return;
        }

        router.get(
            route("checkout.index"),
            { cart_ids: selectedIds },
            { preserveState: true },
        );
    }

    return (
        <>
            <Head title="Keranjang Belanja — Nusaluxe" />
            <div
                style={{
                    fontFamily:
                        "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
                }}
                className="flex min-h-screen w-full flex-col bg-[#FAF8F5] text-[#141414]"
            >
                {/* HEADER FULL-WIDTH SELARAS LANDING PAGE */}
                <header className="sticky top-0 z-40 w-full border-b border-[#EEEEEE] bg-white">
                    <div className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-10 xl:px-14">
                        <div className="flex items-center gap-6">
                            <Link
                                href="/"
                                style={{ fontFamily: "'Oswald', sans-serif" }}
                                className="shrink-0 text-2xl font-bold uppercase tracking-[0.14em] text-[#141414] sm:text-3xl"
                            >
                                NUSALUXE
                            </Link>
                            <span className="hidden h-5 w-[1px] bg-[#E5E5E5] sm:inline-block" />
                            <span className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-[#9A7638] sm:inline-block">
                                Keranjang Belanja
                            </span>
                        </div>

                        <div className="flex items-center gap-3">
                            <Link
                                href="/"
                                className="rounded-full border border-[#E2DBD0] bg-white px-4 py-2 text-xs font-semibold text-[#141414] transition-colors hover:border-[#B89352]"
                            >
                                Katalog
                            </Link>
                            <Link
                                href={route("akun.index")}
                                className="rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B89352]"
                            >
                                Profil &amp; Pesanan
                            </Link>
                        </div>
                    </div>
                </header>

                {/* KONTEN UTAMA FULL-WIDTH */}
                <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-8 sm:px-10 sm:py-10 xl:px-14">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#625D55] transition-colors hover:text-[#141414]"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Lanjut belanja
                        </Link>
                        <p className="text-xs text-[#6E6962]">
                            Menampilkan {cartItems.length} jenis produk di keranjang Anda
                        </p>
                    </div>

                    {cartItems.length === 0 ? (
                        <section className="flex min-h-[55vh] flex-col items-center justify-center rounded-3xl border border-[#E8DFD2] bg-white px-6 py-20 text-center">
                            <ShoppingBag className="mx-auto h-12 w-12 text-[#B89352]" />
                            <h1 className="mt-4 text-2xl font-semibold">
                                Keranjang masih kosong
                            </h1>
                            <p className="mt-2 max-w-md text-sm text-[#6E6962]">
                                Pilih karya adibusana dan wastra pilihan Anda dari katalog Nusaluxe.
                            </p>
                            <Link
                                href="/"
                                className="mt-6 inline-flex rounded-full bg-[#141414] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#B89352]"
                            >
                                Jelajahi katalog
                            </Link>
                        </section>
                    ) : (
                        <div className="grid gap-8 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px]">
                            {/* DAFTAR ITEM KERANJANG */}
                            <section className="overflow-hidden rounded-3xl border border-[#E8DFD2] bg-white shadow-[0_12px_36px_-24px_rgba(20,20,20,0.2)]">
                                <div className="flex items-center justify-between border-b border-[#F0EAE0] px-6 py-5">
                                    <h1 className="text-lg font-semibold">
                                        Barang ({cartItems.length})
                                    </h1>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedIds(
                                                selectedIds.length === cartItems.length
                                                    ? []
                                                    : cartItems.map((item) => item.id),
                                            )
                                        }
                                        className="text-xs font-semibold text-[#9A7638] hover:underline"
                                    >
                                        {selectedIds.length === cartItems.length
                                            ? "Batal pilih semua"
                                            : "Pilih semua"}
                                    </button>
                                </div>

                                <div className="divide-y divide-[#F0EAE0]">
                                    {cartItems.map((item) => {
                                        const selected = selectedIds.includes(item.id);
                                        const availableStock = Number(
                                            item.product?.variants?.find(
                                                (variant) =>
                                                    variant.size_label ===
                                                    item.standard_size,
                                            )?.stock ?? 0,
                                        );

                                        return (
                                            <article
                                                key={item.id}
                                                className="flex items-center gap-4 p-5 sm:gap-6 sm:p-6"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selected}
                                                    onChange={() =>
                                                        setSelectedIds((ids) =>
                                                            selected
                                                                ? ids.filter(
                                                                      (id) => id !== item.id,
                                                                  )
                                                                : [...ids, item.id],
                                                        )
                                                    }
                                                    className="h-4 w-4 rounded border-[#CCC] text-[#141414] focus:ring-[#B89352]"
                                                    aria-label={`Pilih ${item.product?.name}`}
                                                />

                                                <Link
                                                    href={route(
                                                        "products.show",
                                                        item.product?.id,
                                                    )}
                                                    className="h-28 w-24 shrink-0 overflow-hidden rounded-xl border border-[#EFEAE0] bg-[#FAF8F5] sm:h-32 sm:w-28"
                                                >
                                                    <img
                                                        src={item.product?.image_url}
                                                        alt={item.product?.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </Link>

                                                <div className="min-w-0 flex-1">
                                                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A7638]">
                                                        {item.product?.shop?.name}
                                                    </p>
                                                    <Link
                                                        href={route(
                                                            "products.show",
                                                            item.product?.id,
                                                        )}
                                                        className="mt-1 block truncate text-base font-semibold text-[#141414] hover:underline"
                                                    >
                                                        {item.product?.name}
                                                    </Link>
                                                    <p className="mt-1 text-xs text-[#6E6962]">
                                                        Ukuran:{" "}
                                                        <span className="font-semibold text-[#141414]">
                                                            {item.standard_size || "Kustom"}
                                                        </span>
                                                        {availableStock > 0 && (
                                                            <span className="ml-2 text-[#8C857B]">
                                                                (Tersedia {availableStock})
                                                            </span>
                                                        )}
                                                    </p>
                                                    <p className="mt-3 text-base font-bold text-[#141414]">
                                                        {money(unitPrice(item))}
                                                    </p>
                                                </div>

                                                <div className="flex shrink-0 flex-col items-end justify-between gap-6">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            router.delete(
                                                                route(
                                                                    "cart.remove",
                                                                    item.id,
                                                                ),
                                                                { preserveScroll: true },
                                                            )
                                                        }
                                                        className="rounded-full p-2 text-[#777] transition-colors hover:bg-red-50 hover:text-red-600"
                                                        aria-label="Hapus barang"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>

                                                    <div className="flex items-center rounded-xl border border-[#E2DBD0] bg-[#FAF8F5]">
                                                        <button
                                                            type="button"
                                                            disabled={item.quantity <= 1}
                                                            onClick={() =>
                                                                updateQuantity(
                                                                    item,
                                                                    item.quantity - 1,
                                                                )
                                                            }
                                                            className="p-2.5 disabled:opacity-40"
                                                            aria-label="Kurangi jumlah"
                                                        >
                                                            <Minus className="h-3.5 w-3.5" />
                                                        </button>
                                                        <span className="min-w-9 text-center text-xs font-semibold">
                                                            {item.quantity}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                item.quantity >= 20 ||
                                                                item.quantity >= availableStock
                                                            }
                                                            onClick={() =>
                                                                updateQuantity(
                                                                    item,
                                                                    item.quantity + 1,
                                                                )
                                                            }
                                                            className="p-2.5 disabled:opacity-40"
                                                            aria-label="Tambah jumlah"
                                                        >
                                                            <Plus className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            </section>

                            {/* PANEL RINGKASAN BELANJA */}
                            <aside className="h-fit rounded-3xl border border-[#E8DFD2] bg-white p-6 shadow-[0_12px_36px_-24px_rgba(20,20,20,0.2)] sm:p-7">
                                <h2 className="text-lg font-semibold">
                                    Ringkasan belanja
                                </h2>
                                <div className="mt-5 flex items-center justify-between text-sm text-[#5C5751]">
                                    <span>
                                        Total barang dipilih ({totalSelectedQty} item)
                                    </span>
                                    <span className="font-semibold text-[#141414]">
                                        {money(selectedTotal)}
                                    </span>
                                </div>
                                <p className="mt-3 text-xs leading-5 text-[#777066]">
                                    Ongkos kirim otomatis dihitung setelah alamat tujuan dipilih di halaman checkout.
                                </p>
                                <div className="my-5 border-t border-[#F0EAE0]" />
                                <div className="flex items-center justify-between text-base font-bold">
                                    <span>Subtotal</span>
                                    <span className="text-[#9A7638]">
                                        {money(selectedTotal)}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    disabled={!selectedIds.length}
                                    onClick={checkout}
                                    className="mt-6 w-full rounded-full bg-[#141414] px-6 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#B89352] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Lanjut ke checkout
                                </button>
                            </aside>
                        </div>
                    )}
                </main>
            </div>
        </>
    );
}