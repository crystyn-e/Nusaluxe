import React, { useEffect, useMemo, useState } from "react";
import { Head, Link, router, useForm, usePage } from "@inertiajs/react";
import {
    ArrowLeft,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    MapPin,
    Minus,
    Plus,
    ShoppingBag,
} from "lucide-react";

const money = (value) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const ANGLE_LABELS = {
    front: "Depan",
    back: "Belakang",
    right: "Kanan",
    left: "Kiri",
};

export default function ProductShow({ product }) {
    const { auth } = usePage().props;

    const images = useMemo(() => {
        const galleryEntries = Object.entries(product.gallery ?? {})
            .filter(([, image]) => Boolean(image))
            .map(([angle, image]) => ({
                angle,
                label: ANGLE_LABELS[angle] || angle,
                image,
            }));

        if (galleryEntries.length > 0) {
            return galleryEntries;
        }

        if (product.image_url) {
            return [
                { angle: "front", label: "Depan", image: product.image_url },
            ];
        }

        return [];
    }, [product.gallery, product.image_url]);

    const [activeIndex, setActiveIndex] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const [selectedSize, setSelectedSize] = useState(
        product.variants?.find((variant) => Number(variant.stock) > 0)
            ?.size_label ?? "",
    );

    const form = useForm({
        product_id: product.id,
        order_type: "ready",
        standard_size: selectedSize,
        quantity: 1,
        notes: "",
    });

    const variants = product.variants ?? [];
    const selectedVariant = variants.find(
        (variant) => variant.size_label === selectedSize,
    );
    const availableStock = Number(selectedVariant?.stock ?? 0);
    const isOutOfStock = variants.every((v) => Number(v.stock || 0) <= 0);
    const activeImage = images[activeIndex]?.image || product.image_url;

    const handlePrevImage = () => {
        if (images.length <= 1) return;
        setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
    };

    const handleNextImage = () => {
        if (images.length <= 1) return;
        setActiveIndex((prev) => (prev + 1) % images.length);
    };

    useEffect(() => {
        if (images.length <= 1) return;
        const onKeyDown = (event) => {
            if (event.key === "ArrowLeft") {
                setActiveIndex(
                    (prev) => (prev - 1 + images.length) % images.length,
                );
            } else if (event.key === "ArrowRight") {
                setActiveIndex((prev) => (prev + 1) % images.length);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [images.length]);

    function addToCart(checkout = false) {
        if (!auth?.user) {
            router.visit(route("login"));
            return;
        }

        if (
            !selectedVariant ||
            availableStock <= 0 ||
            availableStock < quantity
        ) {
            form.setError(
                "standard_size",
                "Stok ukuran ini sudah habis atau tidak mencukupi.",
            );
            return;
        }

        form.transform((data) => ({
            ...data,
            standard_size: selectedSize,
            quantity,
        }));
        form.post(route("cart.add"), {
            preserveScroll: true,
            onSuccess: () =>
                router.visit(
                    checkout ? route("checkout.index") : route("cart.index"),
                ),
        });
    }

    return (
        <>
            <Head title={`${product.name} — Nusaluxe`} />
            <div className="min-h-screen bg-white text-[#171717]">
                <header className="sticky top-0 z-30 border-b border-[#EEEEEE] bg-white">
                    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
                        <Link
                            href="/"
                            className="text-xl font-bold tracking-[0.16em]"
                        >
                            NUSALUXE
                        </Link>
                        <div className="flex items-center gap-3">
                            <Link
                                href={route("cart.index")}
                                className="relative rounded-full border border-[#E5E5E5] p-2.5 hover:bg-[#F7F7F7]"
                                aria-label="Keranjang"
                            >
                                <ShoppingBag className="h-4 w-4" />
                            </Link>
                            <Link
                                href={route("akun.index")}
                                className="hidden rounded-full border border-[#E5E5E5] px-4 py-2 text-xs font-medium sm:inline-flex"
                            >
                                Profil
                            </Link>
                        </div>
                    </div>
                </header>

                <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
                    <Link
                        href="/"
                        className="mb-6 inline-flex items-center gap-2 text-sm text-[#626262] hover:text-black"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Kembali ke katalog
                    </Link>

                    <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
                        {/* GALERI FOTO DENGAN PANAH GESER KIRI & KANAN */}
                        <section className="space-y-3">
                            <div className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-[#EEEEEE] bg-[#FAFAFA]">
                                <img
                                    src={activeImage}
                                    alt={product.name}
                                    className="h-full w-full object-contain transition-all duration-300"
                                />

                                {images.length > 1 && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={handlePrevImage}
                                            aria-label="Foto sebelumnya"
                                            className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#E5E5E5] bg-white/95 text-[#171717] shadow-md transition hover:scale-105 hover:bg-black hover:text-white"
                                        >
                                            <ChevronLeft className="h-5 w-5" />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleNextImage}
                                            aria-label="Foto berikutnya"
                                            className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#E5E5E5] bg-white/95 text-[#171717] shadow-md transition hover:scale-105 hover:bg-black hover:text-white"
                                        >
                                            <ChevronRight className="h-5 w-5" />
                                        </button>

                                        <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/75 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                                            {images[activeIndex]?.label} (
                                            {activeIndex + 1}/{images.length})
                                        </div>
                                    </>
                                )}
                            </div>

                            {images.length > 1 && (
                                <div className="grid grid-cols-4 gap-3">
                                    {images.map(
                                        ({ angle, label, image }, index) => (
                                            <button
                                                key={angle}
                                                type="button"
                                                onClick={() =>
                                                    setActiveIndex(index)
                                                }
                                                className={`group relative aspect-square overflow-hidden rounded-xl border-2 transition ${
                                                    activeIndex === index
                                                        ? "border-black"
                                                        : "border-[#EEEEEE] opacity-75 hover:opacity-100"
                                                }`}
                                                aria-label={`Lihat foto ${label}`}
                                            >
                                                <img
                                                    src={image}
                                                    alt={label}
                                                    className="h-full w-full object-cover"
                                                />
                                                <span className="absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-center text-[10px] font-medium text-white">
                                                    {label}
                                                </span>
                                            </button>
                                        ),
                                    )}
                                </div>
                            )}
                        </section>

                        {/* DETAIL & PILIHAN PEMBELIAN */}
                        <section className="lg:pt-3">
                            <div className="flex flex-wrap items-center gap-2 text-sm text-[#656565]">
                                <span className="font-medium text-[#765A2D]">
                                    {product.shop?.name}
                                </span>
                                {product.shop?.is_verified && (
                                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                )}
                                <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3.5 w-3.5" />
                                    {product.shop?.city_name || "Indonesia"}
                                </span>
                            </div>
                            <h1 className="mt-3 text-2xl font-semibold leading-tight sm:text-3xl">
                                {product.name}
                            </h1>
                            <p className="mt-5 text-2xl font-semibold">
                                {money(selectedVariant?.price ?? product.price)}
                            </p>
                            <div className="my-6 border-t border-[#EEEEEE]" />

                            <div>
                                <p className="text-sm font-semibold">Ukuran</p>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {variants.map((variant) => {
                                        const available =
                                            Number(variant.stock) > 0;
                                        return (
                                            <button
                                                key={variant.id}
                                                type="button"
                                                disabled={!available}
                                                onClick={() => {
                                                    setSelectedSize(
                                                        variant.size_label,
                                                    );
                                                    setQuantity(1);
                                                    form.clearErrors(
                                                        "standard_size",
                                                    );
                                                }}
                                                className={`min-w-12 rounded-lg border px-4 py-2 text-sm ${
                                                    selectedSize ===
                                                    variant.size_label
                                                        ? "border-black bg-black text-white"
                                                        : "border-[#DDDDDD]"
                                                } disabled:cursor-not-allowed disabled:opacity-40`}
                                            >
                                                {variant.size_label}
                                                {!available ? " (Habis)" : ""}
                                            </button>
                                        );
                                    })}
                                </div>
                                {form.errors.standard_size && (
                                    <p className="mt-2 text-sm text-red-600">
                                        {form.errors.standard_size}
                                    </p>
                                )}
                            </div>

                            <div className="mt-6 flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-sm font-semibold">
                                        Jumlah
                                    </p>
                                    <div className="mt-2 flex items-center rounded-lg border border-[#DDDDDD]">
                                        <button
                                            type="button"
                                            disabled={
                                                quantity <= 1 || isOutOfStock
                                            }
                                            onClick={() =>
                                                setQuantity((current) =>
                                                    Math.max(1, current - 1),
                                                )
                                            }
                                            className="p-2.5 disabled:opacity-40"
                                            aria-label="Kurangi jumlah"
                                        >
                                            <Minus className="h-4 w-4" />
                                        </button>
                                        <span className="min-w-10 text-center text-sm">
                                            {isOutOfStock ? 0 : quantity}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={
                                                isOutOfStock ||
                                                quantity >=
                                                    Math.min(20, availableStock)
                                            }
                                            onClick={() =>
                                                setQuantity((current) =>
                                                    Math.min(
                                                        Math.min(
                                                            20,
                                                            availableStock,
                                                        ),
                                                        current + 1,
                                                    ),
                                                )
                                            }
                                            className="p-2.5 disabled:opacity-40"
                                            aria-label="Tambah jumlah"
                                        >
                                            <Plus className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                                <p className="text-right text-xs text-[#6A6A6A]">
                                    Stok tersedia{" "}
                                    <span className="font-semibold text-[#222]">
                                        {availableStock}
                                    </span>
                                </p>
                            </div>

                            <div className="mt-7 grid gap-3 sm:grid-cols-2">
                                <button
                                    type="button"
                                    disabled={
                                        form.processing ||
                                        isOutOfStock ||
                                        !selectedVariant ||
                                        availableStock <= 0
                                    }
                                    onClick={() => addToCart(false)}
                                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-black px-5 text-sm font-semibold hover:bg-[#F7F7F7] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ShoppingBag className="h-4 w-4" />
                                    {isOutOfStock
                                        ? "Stok habis"
                                        : "Masukkan ke keranjang"}
                                </button>
                                <button
                                    type="button"
                                    disabled={
                                        form.processing ||
                                        isOutOfStock ||
                                        !selectedVariant ||
                                        availableStock <= 0
                                    }
                                    onClick={() => addToCart(true)}
                                    className="min-h-12 rounded-full bg-black px-5 text-sm font-semibold text-white hover:bg-[#333] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {isOutOfStock
                                        ? "Stok habis"
                                        : "Beli sekarang"}
                                </button>
                            </div>

                            <div className="mt-8 border-t border-[#EEEEEE] pt-6">
                                <h2 className="text-sm font-semibold">
                                    Deskripsi produk
                                </h2>
                                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[#555]">
                                    {product.description}
                                </p>
                                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                                    <div>
                                        <dt className="text-[#777]">
                                            Kategori
                                        </dt>
                                        <dd className="mt-1 font-medium">
                                            {product.category}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-[#777]">Bahan</dt>
                                        <dd className="mt-1 font-medium">
                                            {product.material}
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                        </section>
                    </div>
                </main>
            </div>
        </>
    );
}
