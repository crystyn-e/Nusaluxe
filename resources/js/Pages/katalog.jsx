import React, { useState, useMemo } from "react";
import { Head, Link, router, useForm, usePage } from "@inertiajs/react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Search,
    ShoppingBag,
    User,
    Sparkles,
    MapPin,
    CheckCircle2,
    SlidersHorizontal,
    ArrowUpRight,
    ArrowLeft,
    Ruler,
    ChevronLeft,
    ChevronRight,
    X,
    Camera,
    AlertCircle,
} from "lucide-react";

const DEFAULT_SIZE_CHART = [
    {
        size: "S",
        chest: "88 cm",
        waist: "70 cm",
        hips: "94 cm",
        length: "70 cm",
    },
    {
        size: "M",
        chest: "92 cm",
        waist: "74 cm",
        hips: "98 cm",
        length: "72 cm",
    },
    {
        size: "L",
        chest: "98 cm",
        waist: "80 cm",
        hips: "104 cm",
        length: "74 cm",
    },
    {
        size: "XL",
        chest: "104 cm",
        waist: "86 cm",
        hips: "110 cm",
        length: "76 cm",
    },
];

const CATEGORIES = [
    "Semua",
    "Gaun & Kebaya",
    "Setelan & Jas",
    "Batik & Tenun",
    "Atasan & Outer",
];

// Hitung total stok produk (dari variants jika ada, atau kolom stock utama)
function getProductTotalStock(item) {
    if (Array.isArray(item?.variants) && item.variants.length > 0) {
        return item.variants.reduce((sum, v) => sum + Number(v.stock ?? 0), 0);
    }
    if (item?.stock !== undefined && item?.stock !== null) {
        return Number(item.stock);
    }
    return 0;
}

function getSizeStock(item, sizeLabel) {
    if (Array.isArray(item?.variants) && item.variants.length > 0) {
        const found = item.variants.find((v) => v.size_label === sizeLabel);
        return found ? Number(found.stock ?? 0) : 0;
    }
    return getProductTotalStock(item);
}

function parseProductGallery(item) {
    const fallback =
        item?.image_url ||
        "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=900&q=80";
    if (item?.gallery && typeof item.gallery === "object") {
        return {
            front: item.gallery.front || fallback,
            back: item.gallery.back || fallback,
            right: item.gallery.right || fallback,
            left: item.gallery.left || fallback,
        };
    }
    if (
        typeof item?.description === "string" &&
        item.description.includes("[GALLERY_IMAGES]")
    ) {
        try {
            const raw = item.description
                .split("[GALLERY_IMAGES]")[1]
                .split("[SIZE_CHART]")[0];
            const parsed = JSON.parse(raw.trim());
            return {
                front: parsed.front || fallback,
                back: parsed.back || fallback,
                right: parsed.right || fallback,
                left: parsed.left || fallback,
            };
        } catch (e) {
            return {
                front: fallback,
                back: fallback,
                right: fallback,
                left: fallback,
            };
        }
    }
    return { front: fallback, back: fallback, right: fallback, left: fallback };
}

function parseProductSizeChart(item) {
    if (Array.isArray(item?.size_chart) && item.size_chart.length > 0) {
        return item.size_chart;
    }
    if (
        typeof item?.description === "string" &&
        item.description.includes("[SIZE_CHART]")
    ) {
        try {
            const jsonPart = item.description.split("[SIZE_CHART]")[1];
            const parsed = JSON.parse(jsonPart.trim());
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch (e) {
            return DEFAULT_SIZE_CHART;
        }
    }
    return DEFAULT_SIZE_CHART;
}

function parseCleanDescription(item) {
    if (item?.material) return item.material;
    if (typeof item?.description === "string") {
        return item.description
            .split("[GALLERY_IMAGES]")[0]
            .split("[SIZE_CHART]")[0]
            .trim();
    }
    return "Koleksi eksklusif siap pakai dengan potongan presisi dan material premium.";
}

export default function Katalog({
    products = [],
    carts = [],
    embedded = false,
    externalSearch = "",
    onCartAdded = null,
}) {
    const { auth } = usePage().props;
    const user = auth?.user;

    const [localSearch, setLocalSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("Semua");
    const [sortPriceAsc, setSortPriceAsc] = useState(false);

    // State Popup Modal Detail Produk
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [popupAngleIdx, setPopupAngleIdx] = useState(0);

    const cartForm = useForm({
        product_id: "",
        order_type: "ready",
        standard_size: "M",
        quantity: 1,
        notes: "",
    });

    const activeSearch =
        embedded && externalSearch !== "" ? externalSearch : localSearch;
    const catalogItems = products;

    const filteredCatalog = useMemo(() => {
        const list = catalogItems.filter((item) => {
            const matchesCategory =
                selectedCategory === "Semua" ||
                (item.category || "").toLowerCase() ===
                    selectedCategory.toLowerCase();
            const q = activeSearch.trim().toLowerCase();
            const matchesSearch =
                q === "" ||
                (item.name || "").toLowerCase().includes(q) ||
                (item.shop?.name || "").toLowerCase().includes(q) ||
                (item.shop?.city_name || "").toLowerCase().includes(q);
            return matchesCategory && matchesSearch;
        });

        if (sortPriceAsc) {
            return [...list].sort((a, b) => Number(a.price) - Number(b.price));
        }
        return list;
    }, [catalogItems, selectedCategory, sortPriceAsc, activeSearch]);

    const totalCartBadge = carts.reduce(
        (acc, item) => acc + Number(item.quantity || 1),
        0,
    );

    const openDetailPopup = (item) => {
        const totalStock = getProductTotalStock(item);
        if (totalStock <= 0) return;

        // Pilih ukuran pertama yang masih punya stok > 0
        const firstAvailableVariant = (item.variants || []).find(
            (v) => Number(v.stock ?? 0) > 0,
        );
        const defaultSize =
            firstAvailableVariant?.size_label ||
            (item.variants?.[0]?.size_label ?? "M");

        setPopupAngleIdx(0);
        cartForm.setData({
            product_id: item.id,
            order_type: "ready",
            standard_size: defaultSize,
            quantity: 1,
            notes: "",
        });
        setSelectedProduct(item);
    };

    const submitAddToCart = (e) => {
        e.preventDefault();
        if (!user) {
            router.visit(route("login"));
            return;
        }
        const availableStock = getSizeStock(
            selectedProduct,
            cartForm.data.standard_size,
        );
        if (availableStock <= 0) {
            return;
        }

        cartForm.post(route("cart.add"), {
            preserveScroll: true,
            onSuccess: () => {
                setSelectedProduct(null);
                if (typeof onCartAdded === "function") {
                    onCartAdded();
                }
            },
        });
    };

    const activeGallery = selectedProduct
        ? parseProductGallery(selectedProduct)
        : null;
    const popupAngles = activeGallery
        ? [
              { key: "front", label: "Tampak Depan", src: activeGallery.front },
              {
                  key: "back",
                  label: "Tampak Belakang",
                  src: activeGallery.back,
              },
              {
                  key: "right",
                  label: "Samping Kanan",
                  src: activeGallery.right,
              },
              { key: "left", label: "Samping Kiri", src: activeGallery.left },
          ]
        : [];
    const activeSizeChart = selectedProduct
        ? (selectedProduct.variants || []).length
            ? selectedProduct.variants.map((variant) => {
                  const row = parseProductSizeChart(selectedProduct).find(
                      (item) => item.size === variant.size_label,
                  );
                  return (
                      row || {
                          size: variant.size_label,
                          chest: "-",
                          waist: "-",
                          hips: "-",
                          length: "-",
                      }
                  );
              })
            : parseProductSizeChart(selectedProduct)
        : [];
    const selectedSizeRow =
        activeSizeChart.find((r) => r.size === cartForm.data.standard_size) ||
        activeSizeChart[0];

    const selectedSizeStock = selectedProduct
        ? getSizeStock(selectedProduct, cartForm.data.standard_size)
        : 0;
    const isPopupOutOfStock = selectedSizeStock <= 0;

    const catalogContent = (
        <section
            id="katalog"
            className="w-full max-w-[1440px] mx-auto px-5 sm:px-10 xl:px-14 pt-6 pb-24"
        >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                <div>
                    <span
                        style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B89352]"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        Etalase Butik Pilihan Indonesia
                    </span>
                    <h2
                        style={{ letterSpacing: "-0.03em" }}
                        className="text-2xl sm:text-4xl font-semibold text-[#141414] mt-1.5"
                    >
                        Katalog Koleksi Busana
                    </h2>
                    <p className="text-xs sm:text-sm text-[#6E6962] mt-1.5">
                        Klik <strong>Detail</strong> pada produk untuk melihat
                        tampilan 4 sudut pandang, ketersediaan stok, &amp;
                        panduan ukuran badan.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {embedded && (
                        <div className="relative w-full sm:w-64">
                            <Search className="w-4 h-4 text-[#8C857B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={localSearch}
                                onChange={(e) => setLocalSearch(e.target.value)}
                                placeholder="Cari busana atau butik..."
                                className="w-full rounded-full bg-white border border-[#E2DBD0] pl-10 pr-4 py-2 text-xs text-[#141414] placeholder-[#9C958B] focus:border-[#B89352] focus:outline-none"
                            />
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={() => setSortPriceAsc(!sortPriceAsc)}
                        className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold border transition-all ${
                            sortPriceAsc
                                ? "bg-[#141414] text-white border-[#141414]"
                                : "bg-white text-[#141414] border-[#E2DBD0] hover:border-[#B89352]"
                        }`}
                    >
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[#B89352]" />
                        <span>
                            {sortPriceAsc
                                ? "Harga: Terendah ke Tertinggi"
                                : "Urutkan Harga Terendah"}
                        </span>
                    </button>
                </div>
            </div>

            {/* Filter Kategori */}
            <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 no-scrollbar">
                {CATEGORIES.map((category) => (
                    <button
                        key={category}
                        type="button"
                        onClick={() => setSelectedCategory(category)}
                        className={`rounded-full px-5 py-2.5 text-xs font-semibold whitespace-nowrap transition-all ${
                            selectedCategory === category
                                ? "bg-[#141414] text-white shadow-sm"
                                : "bg-white border border-[#E2DBD0] text-[#5C5751] hover:border-[#141414] hover:text-[#141414]"
                        }`}
                    >
                        {category}
                    </button>
                ))}
            </div>

            {/* Grid Kartu Produk */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
                {filteredCatalog.map((item) => {
                    const sizeChart = parseProductSizeChart(item);
                    const totalStock = getProductTotalStock(item);
                    const isOutOfStock = totalStock <= 0;

                    return (
                        <div
                            key={item.id}
                            onClick={() =>
                                !isOutOfStock && openDetailPopup(item)
                            }
                            className={`group rounded-[28px] bg-white border border-[#EAE3D8] overflow-hidden shadow-[0_10px_30px_-15px_rgba(20,20,20,0.07)] transition-all duration-300 flex flex-col justify-between ${
                                isOutOfStock
                                    ? "cursor-not-allowed opacity-85"
                                    : "cursor-pointer hover:shadow-[0_24px_48px_-16px_rgba(20,20,20,0.16)] hover:-translate-y-1"
                            }`}
                        >
                            <div>
                                {/* Foto Utama + Badge Stok */}
                                <div className="relative aspect-[3/4] bg-white overflow-hidden">
                                    <img
                                        src={item.image_url}
                                        alt={item.name}
                                        className={`w-full h-full object-cover object-center transition-transform duration-700 ${
                                            isOutOfStock
                                                ? "grayscale-[45%]"
                                                : "group-hover:scale-105"
                                        }`}
                                    />

                                    {/* Badge Status Stok di Pojok Kiri Atas */}
                                    <div className="absolute top-3.5 left-3.5">
                                        {isOutOfStock ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                                                Stok Habis
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#141414]/85 backdrop-blur-xs px-3 py-1 text-[10px] font-semibold text-[#E5C890]">
                                                Stok: {totalStock} pcs
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Info Ringkas Produk */}
                                <div className="p-5 pb-3">
                                    <div className="flex items-center justify-between gap-1 text-[11px] text-[#76716B] mb-1.5">
                                        <span className="font-semibold text-[#9A7638] truncate inline-flex items-center gap-1">
                                            {item.shop?.name ||
                                                "Butik Nusaluxe"}
                                            {item.shop?.is_verified && (
                                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                            )}
                                        </span>
                                        <span className="inline-flex items-center gap-0.5 shrink-0">
                                            <MapPin className="w-3 h-3" />
                                            {item.shop?.city_name ||
                                                "Indonesia"}
                                        </span>
                                    </div>

                                    <h3 className="text-[15px] font-semibold text-[#141414] line-clamp-2 leading-snug group-hover:text-[#9A7638] transition-colors">
                                        {item.name}
                                    </h3>

                                    {/* Pilihan Size + Indikator Stok per Size */}
                                    <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                                        {sizeChart.map((row) => {
                                            const sizeStock = getSizeStock(
                                                item,
                                                row.size,
                                            );
                                            const sizeEmpty = sizeStock <= 0;
                                            return (
                                                <span
                                                    key={row.size}
                                                    className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                                                        sizeEmpty
                                                            ? "bg-gray-100 border-gray-200 text-gray-400 line-through"
                                                            : "bg-white border-[#E6DFD3] text-[#141414]"
                                                    }`}
                                                >
                                                    {row.size}
                                                    {!sizeEmpty &&
                                                        ` (${sizeStock})`}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Footer Kartu */}
                            <div className="px-5 py-4 flex items-center justify-between gap-2 border-t border-[#EEEEEE] bg-white">
                                <div>
                                    <p className="text-base font-bold text-[#141414]">
                                        Rp{" "}
                                        {Number(item.price).toLocaleString(
                                            "id-ID",
                                        )}
                                    </p>
                                    <p
                                        className={`text-[10px] font-semibold ${
                                            isOutOfStock
                                                ? "text-red-600"
                                                : totalStock <= 3
                                                  ? "text-amber-700"
                                                  : "text-emerald-700"
                                        }`}
                                    >
                                        {isOutOfStock
                                            ? "Tidak tersedia"
                                            : `Sisa stok ${totalStock} pcs`}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    disabled={isOutOfStock}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        openDetailPopup(item);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] text-white px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider hover:bg-[#B89352] transition-colors disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                                >
                                    <span>
                                        {isOutOfStock ? "Stok Habis" : "Detail"}
                                    </span>
                                    {!isOutOfStock && (
                                        <ArrowUpRight className="w-3.5 h-3.5" />
                                    )}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {filteredCatalog.length === 0 && (
                <div className="rounded-2xl border border-[#E6E0D6] bg-white px-6 py-16 text-center">
                    <ShoppingBag className="mx-auto h-8 w-8 text-[#8C682F]" />
                    <h3 className="mt-4 text-lg font-semibold text-[#211F1B]">
                        Belum ada produk di katalog
                    </h3>
                    <p className="mt-2 text-sm text-[#777066]">
                        Produk butik yang sudah disetujui akan tampil di sini.
                    </p>
                </div>
            )}

            {/* POPUP MODAL SPLIT-SCREEN: GALERI 4 SUDUT PANDANG + SIZE CHART + KERANJANG */}
            <AnimatePresence>
                {selectedProduct && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedProduct(null)}
                            className="fixed inset-0 bg-[#141414]/65 backdrop-blur-md"
                        />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.94, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.94, y: 20 }}
                            transition={{
                                duration: 0.35,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            className="relative z-10 w-full max-w-5xl max-h-[90vh] rounded-[32px] bg-white border border-[#E6E0D6] shadow-[0_32px_80px_rgba(0,0,0,0.35)] overflow-hidden grid grid-cols-1 lg:grid-cols-12"
                        >
                            {/* Tombol Tutup Popup */}
                            <button
                                type="button"
                                onClick={() => setSelectedProduct(null)}
                                className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-white/95 border border-[#E2DBD0] text-[#141414] flex items-center justify-center shadow-md hover:bg-[#141414] hover:text-white transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>

                            {/* KIRI POPUP: Galeri Interaktif 4 Sudut Pandang */}
                            <div className="lg:col-span-6 bg-white p-5 sm:p-7 flex flex-col justify-between gap-4">
                                <div className="relative aspect-[3/4] max-h-[470px] w-full rounded-2xl overflow-hidden bg-white shadow-inner">
                                    <AnimatePresence mode="wait">
                                        <motion.img
                                            key={
                                                popupAngles[popupAngleIdx]?.key
                                            }
                                            src={
                                                popupAngles[popupAngleIdx]?.src
                                            }
                                            alt={`${selectedProduct.name} - ${popupAngles[popupAngleIdx]?.label}`}
                                            initial={{
                                                opacity: 0,
                                                x: 24,
                                                scale: 1.03,
                                            }}
                                            animate={{
                                                opacity: 1,
                                                x: 0,
                                                scale: 1,
                                            }}
                                            exit={{ opacity: 0, x: -24 }}
                                            transition={{
                                                duration: 0.35,
                                                ease: [0.22, 1, 0.36, 1],
                                            }}
                                            className="w-full h-full object-cover object-center"
                                        />
                                    </AnimatePresence>

                                    <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#141414]/85 backdrop-blur-md text-white px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider">
                                        <Camera className="w-3.5 h-3.5 text-[#E5C890]" />
                                        {popupAngles[popupAngleIdx]?.label}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setPopupAngleIdx(
                                                (prev) =>
                                                    (prev -
                                                        1 +
                                                        popupAngles.length) %
                                                    popupAngles.length,
                                            )
                                        }
                                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-[#141414] flex items-center justify-center shadow hover:bg-[#141414] hover:text-white transition-colors"
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setPopupAngleIdx(
                                                (prev) =>
                                                    (prev + 1) %
                                                    popupAngles.length,
                                            )
                                        }
                                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-[#141414] flex items-center justify-center shadow hover:bg-[#141414] hover:text-white transition-colors"
                                    >
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>

                                <div className="grid grid-cols-4 gap-2.5">
                                    {popupAngles.map((angle, idx) => (
                                        <button
                                            key={angle.key}
                                            type="button"
                                            onClick={() =>
                                                setPopupAngleIdx(idx)
                                            }
                                            className={`rounded-xl overflow-hidden border-2 transition-all bg-white ${
                                                popupAngleIdx === idx
                                                    ? "border-[#141414] shadow-sm scale-[1.02]"
                                                    : "border-transparent opacity-70 hover:opacity-100"
                                            }`}
                                        >
                                            <div className="aspect-[3/4] bg-white">
                                                <img
                                                    src={angle.src}
                                                    alt={angle.label}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                            <div className="py-1.5 px-1 text-center">
                                                <span className="block text-[9px] font-bold uppercase tracking-wider text-[#141414] truncate">
                                                    {angle.label}
                                                </span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* KANAN POPUP: Spesifikasi Bahan, Size Chart & Pemesanan */}
                            <div className="lg:col-span-6 p-6 sm:p-8 overflow-y-auto max-h-[90vh] space-y-5">
                                <div className="pr-8">
                                    <span
                                        style={{
                                            fontFamily:
                                                "'Space Grotesk', sans-serif",
                                        }}
                                        className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A7638]"
                                    >
                                        {selectedProduct.shop?.name} •{" "}
                                        {selectedProduct.shop?.city_name}
                                        {selectedProduct.shop?.is_verified && (
                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                        )}
                                    </span>
                                    <h3 className="text-xl sm:text-2xl font-semibold text-[#141414] mt-1 leading-snug">
                                        {selectedProduct.name}
                                    </h3>
                                    <div className="mt-1.5 flex items-center gap-3">
                                        <p className="text-xl font-bold text-[#141414]">
                                            Rp{" "}
                                            {Number(
                                                selectedProduct.price,
                                            ).toLocaleString("id-ID")}
                                        </p>
                                        <span
                                            className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                                                isPopupOutOfStock
                                                    ? "bg-red-100 text-red-700"
                                                    : "bg-emerald-100 text-emerald-800"
                                            }`}
                                        >
                                            {isPopupOutOfStock
                                                ? "Stok Habis"
                                                : `Stok Size ${cartForm.data.standard_size}: ${selectedSizeStock} pcs`}
                                        </span>
                                    </div>
                                </div>

                                {/* Deskripsi Bahan */}
                                <div className="rounded-2xl bg-white border border-[#E6E0D6] p-4 space-y-1">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#9A7638]">
                                        Detail Bahan &amp; Konstruksi
                                    </p>
                                    <p className="text-xs sm:text-sm text-[#4A4641] leading-relaxed">
                                        {parseCleanDescription(selectedProduct)}
                                    </p>
                                </div>

                                {/* Tabel Panduan Ukuran Badan Toko */}
                                <div className="rounded-2xl bg-white border border-[#E6DFD3] p-4 space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-bold uppercase tracking-wider text-[#141414] flex items-center gap-1.5">
                                            <Ruler className="w-4 h-4 text-[#B89352]" />
                                            Panduan Ukuran Badan Toko
                                        </p>
                                        <span className="text-[10px] text-[#76716B]">
                                            Klik baris untuk memilih
                                        </span>
                                    </div>

                                    <div className="overflow-x-auto">
                                        <table className="w-full text-xs text-left">
                                            <thead>
                                                <tr className="border-b border-[#E5DEC9] text-[#76716B] text-[10px] uppercase">
                                                    <th className="py-2 pl-2 pr-2">
                                                        Size
                                                    </th>
                                                    <th className="py-2 px-2">
                                                        Dada
                                                    </th>
                                                    <th className="py-2 px-2">
                                                        Pinggang
                                                    </th>
                                                    <th className="py-2 px-2">
                                                        Pinggul
                                                    </th>
                                                    <th className="py-2 pl-2 pr-2">
                                                        Panjang
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#EFE9DE]">
                                                {activeSizeChart.map((row) => {
                                                    const rowStock =
                                                        getSizeStock(
                                                            selectedProduct,
                                                            row.size,
                                                        );
                                                    const rowEmpty =
                                                        rowStock <= 0;
                                                    const isSelected =
                                                        cartForm.data
                                                            .standard_size ===
                                                        row.size;
                                                    return (
                                                        <tr
                                                            key={row.size}
                                                            onClick={() => {
                                                                if (rowEmpty)
                                                                    return;
                                                                cartForm.setData(
                                                                    {
                                                                        ...cartForm.data,
                                                                        standard_size:
                                                                            row.size,
                                                                        quantity:
                                                                            Math.min(
                                                                                Number(
                                                                                    cartForm
                                                                                        .data
                                                                                        .quantity,
                                                                                ) ||
                                                                                    1,
                                                                                rowStock,
                                                                            ),
                                                                    },
                                                                );
                                                            }}
                                                            className={`transition-colors ${
                                                                rowEmpty
                                                                    ? "cursor-not-allowed opacity-45 line-through"
                                                                    : isSelected
                                                                      ? "cursor-pointer bg-[#141414] text-white font-semibold"
                                                                      : "cursor-pointer hover:bg-[#FAF8F5] text-[#141414]"
                                                            }`}
                                                        >
                                                            <td className="py-2 pl-2 pr-2 rounded-l-lg font-bold">
                                                                {row.size}
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                {row.chest}
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                {row.waist}
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                {row.hips}
                                                            </td>
                                                            <td className="py-2 pl-2 pr-2 rounded-r-lg">
                                                                {row.length}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Form Pilih Size & Masuk Keranjang */}
                                <form
                                    onSubmit={submitAddToCart}
                                    className="space-y-4"
                                >
                                    <div>
                                        <label className="block text-[10px] font-semibold uppercase text-[#5C5751] mb-2">
                                            Ukuran Terpilih:{" "}
                                            {cartForm.data.standard_size}{" "}
                                            (Lingkar Dada{" "}
                                            {selectedSizeRow?.chest})
                                        </label>
                                        <div className="grid grid-cols-4 gap-2">
                                            {activeSizeChart.map((row) => {
                                                const sizeStock = getSizeStock(
                                                    selectedProduct,
                                                    row.size,
                                                );
                                                const sizeEmpty =
                                                    sizeStock <= 0;
                                                return (
                                                    <button
                                                        key={row.size}
                                                        type="button"
                                                        disabled={sizeEmpty}
                                                        onClick={() =>
                                                            cartForm.setData({
                                                                ...cartForm.data,
                                                                standard_size:
                                                                    row.size,
                                                                quantity:
                                                                    Math.min(
                                                                        Number(
                                                                            cartForm
                                                                                .data
                                                                                .quantity,
                                                                        ) || 1,
                                                                        sizeStock,
                                                                    ),
                                                            })
                                                        }
                                                        className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                                                            sizeEmpty
                                                                ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400 line-through"
                                                                : cartForm.data
                                                                        .standard_size ===
                                                                    row.size
                                                                  ? "bg-[#141414] text-white border-[#141414]"
                                                                  : "bg-white text-[#141414] border-[#DED7CC] hover:border-[#B89352]"
                                                        }`}
                                                    >
                                                        {row.size} (
                                                        {sizeEmpty
                                                            ? "Habis"
                                                            : sizeStock}
                                                        )
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-3">
                                        <div>
                                            <label className="block text-[10px] font-semibold uppercase text-[#5C5751] mb-1">
                                                Jumlah
                                            </label>
                                            <input
                                                type="number"
                                                min="1"
                                                max={Math.max(
                                                    1,
                                                    selectedSizeStock,
                                                )}
                                                disabled={isPopupOutOfStock}
                                                value={cartForm.data.quantity}
                                                onChange={(e) => {
                                                    const val = Math.min(
                                                        Math.max(
                                                            1,
                                                            Number(
                                                                e.target.value,
                                                            ),
                                                        ),
                                                        Math.max(
                                                            1,
                                                            selectedSizeStock,
                                                        ),
                                                    );
                                                    cartForm.setData(
                                                        "quantity",
                                                        val,
                                                    );
                                                }}
                                                className="w-full rounded-xl border border-[#DED7CC] bg-white px-3 py-2 text-sm disabled:bg-gray-100"
                                            />
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-semibold uppercase text-[#5C5751] mb-1">
                                                Catatan (Opsional)
                                            </label>
                                            <input
                                                type="text"
                                                disabled={isPopupOutOfStock}
                                                placeholder="Contoh: Packing dengan garment box"
                                                value={cartForm.data.notes}
                                                onChange={(e) =>
                                                    cartForm.setData(
                                                        "notes",
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-xl border border-[#DED7CC] bg-white px-3 py-2 text-xs disabled:bg-gray-100"
                                            />
                                        </div>
                                    </div>

                                    {isPopupOutOfStock && (
                                        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                                            <AlertCircle className="h-4 w-4 shrink-0" />
                                            <span>
                                                Stok habis — produk ini tidak
                                                dapat dimasukkan ke keranjang
                                                atau di-checkout.
                                            </span>
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={
                                            cartForm.processing ||
                                            isPopupOutOfStock
                                        }
                                        className="w-full rounded-full bg-[#141414] text-white py-3.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#B89352] transition-colors flex items-center justify-center gap-2 shadow-lg disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 disabled:shadow-none"
                                    >
                                        <ShoppingBag className="w-4 h-4" />
                                        <span>
                                            {isPopupOutOfStock
                                                ? "Stok Habis"
                                                : `Masukkan Size ${cartForm.data.standard_size} ke Keranjang`}
                                        </span>
                                    </button>
                                </form>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </section>
    );

    if (embedded) {
        return catalogContent;
    }

    return (
        <>
            <Head title="Katalog Kurasi Busana — Nusaluxe" />
            <div
                style={{
                    fontFamily:
                        "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
                }}
                className="min-h-screen bg-white text-[#141414] selection:bg-[#B89352] selection:text-white"
            >
                <header className="sticky top-0 z-40 border-b border-[#EEEEEE] bg-white">
                    <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-10 xl:px-14 h-20 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <Link
                                href={
                                    user ? route("cart.index") : route("login")
                                }
                                style={{ fontFamily: "'Oswald', sans-serif" }}
                                className="text-2xl sm:text-3xl tracking-[0.14em] font-bold uppercase text-[#141414]"
                            >
                                NUSALUXE
                            </Link>
                            <Link
                                href="/"
                                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/85 border border-[#DFD5C5] px-3.5 py-1.5 text-[11px] font-semibold text-[#5C5751] hover:text-[#141414] hover:border-[#141414] transition-colors"
                            >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                <span>Beranda</span>
                            </Link>
                        </div>

                        <div className="flex-1 max-w-xl hidden md:flex items-center relative">
                            <Search className="w-4 h-4 text-[#8C857B] absolute left-4 pointer-events-none" />
                            <input
                                type="text"
                                value={localSearch}
                                onChange={(e) => setLocalSearch(e.target.value)}
                                placeholder="Cari kebaya, jas, batik kontemporer, atau nama butik..."
                                className="w-full rounded-full bg-white/90 border border-[#DFD6C7] pl-11 pr-4 py-2.5 text-xs sm:text-sm text-[#141414] placeholder-[#9C958B] focus:border-[#B89352] focus:ring-2 focus:ring-[#B89352]/20 focus:outline-none transition-all"
                            />
                        </div>

                        <div className="flex items-center gap-2.5">
                            <Link
                                href={
                                    user ? route("cart.index") : route("login")
                                }
                                className="relative p-2.5 rounded-full bg-white/90 border border-[#DFD6C7] text-[#141414] hover:border-[#B89352] transition-colors"
                                title="Keranjang Belanja"
                            >
                                <ShoppingBag className="w-4 h-4" />
                                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#141414] text-[#FAF8F5] text-[10px] font-bold flex items-center justify-center">
                                    {totalCartBadge}
                                </span>
                            </Link>

                            {user ? (
                                <Link
                                    href={route("akun.index")}
                                    className="inline-flex items-center gap-2 rounded-full bg-[#141414] text-[#FAF8F5] px-4 py-2 text-xs font-semibold hover:bg-[#B89352] transition-colors"
                                >
                                    <User className="w-3.5 h-3.5 text-[#E5C890]" />
                                    <span className="max-w-[100px] truncate">
                                        {user.name.split(" ")[0]}
                                    </span>
                                </Link>
                            ) : (
                                <Link
                                    href={route("login")}
                                    className="rounded-full bg-[#141414] text-[#FAF8F5] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] hover:bg-[#B89352]"
                                >
                                    Masuk
                                </Link>
                            )}
                        </div>
                    </div>
                </header>

                {catalogContent}
            </div>
        </>
    );
}
