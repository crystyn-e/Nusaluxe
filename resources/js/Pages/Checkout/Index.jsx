import React, { useEffect, useMemo, useState } from "react";
import { Head, Link, router, useForm, usePage } from "@inertiajs/react";
import axios from "axios";
import {
    AlertCircle,
    ArrowLeft,
    Banknote,
    Briefcase,
    Check,
    CheckCircle2,
    CreditCard,
    Home,
    MapPin,
    MessageSquareText,
    Minus,
    Plus,
    ShieldCheck,
    Trash2,
    Truck,
    X,
    Zap,
} from "lucide-react";

const money = (value) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

function priceFor(item) {
    const variant = item.product?.variants?.find(
        (option) => option.size_label === item.standard_size,
    );
    return Number(variant?.price ?? item.product?.price ?? 0);
}

function calculateIndonesianShipping(provinceName = "", totalQty = 1) {
    const prov = provinceName.toUpperCase();
    const weightFactor = Math.max(1, Math.ceil(totalQty / 2));

    let regCost = 28000;
    let expCost = 49000;

    if (prov.includes("SUMATERA UTARA") || prov.includes("MEDAN")) {
        regCost = 12000;
        expCost = 22000;
    } else if (
        prov.includes("SUMATERA") ||
        prov.includes("ACEH") ||
        prov.includes("RIAU") ||
        prov.includes("JAMBI") ||
        prov.includes("LAMPUNG") ||
        prov.includes("BENGKULU")
    ) {
        regCost = 22000;
        expCost = 39000;
    } else if (
        prov.includes("JAKARTA") ||
        prov.includes("JAWA") ||
        prov.includes("BANTEN") ||
        prov.includes("YOGYAKARTA")
    ) {
        regCost = 25000;
        expCost = 43000;
    } else if (prov.includes("BALI") || prov.includes("NUSA TENGGARA")) {
        regCost = 35000;
        expCost = 59000;
    } else if (prov.includes("KALIMANTAN") || prov.includes("SULAWESI")) {
        regCost = 44000;
        expCost = 72000;
    } else if (prov.includes("PAPUA") || prov.includes("MALUKU")) {
        regCost = 69000;
        expCost = 108000;
    }

    const today = new Date();
    const fmt = (d) =>
        d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });

    const expStart = new Date(today);
    expStart.setDate(today.getDate() + 1);
    const expEnd = new Date(today);
    expEnd.setDate(today.getDate() + 2);

    const regStart = new Date(today);
    regStart.setDate(today.getDate() + 2);
    const regEnd = new Date(today);
    regEnd.setDate(today.getDate() + 4);

    return [
        {
            tier: "reguler",
            courier_code: "reg-std",
            courier_name: "Reguler",
            courier_detail: "J&T Express / JNE REG",
            eta: `${fmt(regStart)} - ${fmt(regEnd)}`,
            cost: regCost * weightFactor,
            quote_token: `REG-${Date.now()}`,
        },
        {
            tier: "express",
            courier_code: "exp-yes",
            courier_name: "Express",
            courier_detail: "JNE YES / SiCepat BEST",
            eta: `${fmt(expStart)} - ${fmt(expEnd)}`,
            cost: expCost * weightFactor,
            quote_token: `EXP-${Date.now()}`,
        },
    ];
}

export default function CheckoutIndex({
    cartItems = [],
    addresses = [],
    cartIds = [],
    midtrans = {},
}) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const storageKey = `nusaluxe_addresses_user_${user?.id || "guest"}`;

    useEffect(() => {
        if (typeof window === "undefined") return;
        const clientKey = midtrans?.client_key;
        if (!clientKey) return;

        const scriptId = "midtrans-snap-script";
        if (document.getElementById(scriptId)) return;

        const script = document.createElement("script");
        script.id = scriptId;
        script.src = midtrans?.is_production
            ? "https://app.midtrans.com/snap/snap.js"
            : "https://app.sandbox.midtrans.com/snap/snap.js";
        script.setAttribute("data-client-key", clientKey);
        script.async = true;
        document.body.appendChild(script);
    }, [midtrans]);

    const [savedAddresses, setSavedAddresses] = useState(() => {
        if (typeof window === "undefined") return addresses;
        try {
            const raw = window.localStorage.getItem(storageKey);
            const local = raw ? JSON.parse(raw) : [];
            const merged = [...addresses];
            if (Array.isArray(local)) {
                local.forEach((item) => {
                    const exists = merged.some(
                        (m) =>
                            m.street_address === item.street_address &&
                            m.regency === item.regency &&
                            m.recipient_name === item.recipient_name,
                    );
                    if (!exists) merged.push(item);
                });
            }
            return merged;
        } catch {
            return addresses;
        }
    });

    useEffect(() => {
        if (Array.isArray(addresses) && addresses.length > 0) {
            setSavedAddresses((prev) => {
                const merged = [...addresses];
                prev.forEach((item) => {
                    const exists = merged.some(
                        (m) =>
                            m.street_address === item.street_address &&
                            m.regency === item.regency &&
                            m.recipient_name === item.recipient_name,
                    );
                    if (!exists) merged.push(item);
                });
                if (typeof window !== "undefined") {
                    window.localStorage.setItem(
                        storageKey,
                        JSON.stringify(merged),
                    );
                }
                return merged;
            });
        }
    }, [addresses, storageKey]);

    const defaultAddr = useMemo(
        () =>
            savedAddresses.find((a) => a.is_default) ||
            savedAddresses[0] ||
            null,
        [savedAddresses],
    );

    const [addressModalOpen, setAddressModalOpen] = useState(false);
    const [modalView, setModalView] = useState(
        savedAddresses.length > 0 ? "list" : "form",
    );

    const [provinces, setProvinces] = useState([]);
    const [regencies, setRegencies] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [villages, setVillages] = useState([]);

    const [provId, setProvId] = useState("");
    const [regId, setRegId] = useState("");
    const [distId, setDistId] = useState("");
    const [villId, setVillId] = useState("");

    const [addrForm, setAddrForm] = useState({
        recipient_name: user?.name ?? "",
        phone: user?.phone ?? "",
        province: "",
        regency: "",
        district: "",
        village: "",
        postal_code: "",
        street_address: "",
        landmark: "",
        label_type: "Rumah",
        is_default: true,
    });

    const [selectedTier, setSelectedTier] = useState("reguler");
    const [rates, setRates] = useState([]);
    const [ratesLoading, setRatesLoading] = useState(false);
    const [selectedRate, setSelectedRate] = useState(null);
    const [buyerNote, setBuyerNote] = useState("");
    const [paymentMethod, setPaymentMethod] = useState(
        "Midtrans Snap (VA / QRIS / Kartu)",
    );
    const [busyQtyId, setBusyQtyId] = useState(null);
    const [submittingPay, setSubmittingPay] = useState(false);
    const [statusAlert, setStatusAlert] = useState(null);

    const effectiveCartIds = useMemo(
        () => (cartIds.length > 0 ? cartIds : cartItems.map((item) => item.id)),
        [cartIds, cartItems],
    );

    const form = useForm({
        cart_ids: effectiveCartIds,
        quote_token: "",
        shipping_courier: "",
        shipping_cost: 0,
        payment_method: "Midtrans Snap (VA / QRIS / Kartu)",
        shipping_address: "",
        buyer_notes: "",
        address: {
            recipient_name: defaultAddr?.recipient_name ?? "",
            phone: defaultAddr?.phone ?? "",
            street_address: defaultAddr?.street_address ?? "",
            destination_id: defaultAddr?.destination_id ?? "",
            province: defaultAddr?.province ?? "",
            regency: defaultAddr?.regency ?? "",
            district: defaultAddr?.district ?? "",
            village: defaultAddr?.village ?? "",
            postal_code: defaultAddr?.postal_code ?? "",
            is_default: defaultAddr?.is_default ?? true,
        },
    });

    useEffect(() => {
        if (defaultAddr && !form.data.address.street_address) {
            applyAddressToCheckout(defaultAddr);
        }
    }, [defaultAddr]);

    const totalQty = useMemo(
        () =>
            cartItems.reduce(
                (sum, item) => sum + Number(item.quantity || 1),
                0,
            ),
        [cartItems],
    );

    const subtotal = useMemo(
        () =>
            cartItems.reduce(
                (sum, item) =>
                    sum + priceFor(item) * Number(item.quantity || 1),
                0,
            ),
        [cartItems],
    );

    const shippingCost = Number(selectedRate?.cost ?? 0);

    useEffect(() => {
        fetch("https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json")
            .then((r) => r.json())
            .then((d) => setProvinces(Array.isArray(d) ? d : []))
            .catch(() => setProvinces([]));
    }, []);

    useEffect(() => {
        if (!provId) {
            setRegencies([]);
            return;
        }
        fetch(
            `https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${provId}.json`,
        )
            .then((r) => r.json())
            .then((d) => setRegencies(Array.isArray(d) ? d : []))
            .catch(() => setRegencies([]));
    }, [provId]);

    useEffect(() => {
        if (!regId) {
            setDistricts([]);
            return;
        }
        fetch(
            `https://www.emsifa.com/api-wilayah-indonesia/api/districts/${regId}.json`,
        )
            .then((r) => r.json())
            .then((d) => setDistricts(Array.isArray(d) ? d : []))
            .catch(() => setDistricts([]));
    }, [regId]);

    useEffect(() => {
        if (!distId) {
            setVillages([]);
            return;
        }
        fetch(
            `https://www.emsifa.com/api-wilayah-indonesia/api/villages/${distId}.json`,
        )
            .then((r) => r.json())
            .then((d) => setVillages(Array.isArray(d) ? d : []))
            .catch(() => setVillages([]));
    }, [distId]);

    useEffect(() => {
        const addr = form.data.address;
        if (!addr.province && !addr.regency) {
            setRates([]);
            setSelectedRate(null);
            return;
        }

        let cancelled = false;
        setRatesLoading(true);

        const keyword = [addr.village, addr.district, addr.regency]
            .filter(Boolean)
            .join(" ");

        axios
            .get(route("shipping.destinations"), {
                params: { search: keyword || addr.regency || addr.province },
                headers: { Accept: "application/json" },
            })
            .then(({ data }) => {
                const destId = data?.data?.[0]?.id || addr.destination_id;
                if (!destId) throw new Error("Fallback");
                return axios.post(
                    route("shipping.rates"),
                    { cart_ids: effectiveCartIds, destination_id: destId },
                    { headers: { Accept: "application/json" } },
                );
            })
            .then(({ data }) => {
                if (cancelled) return;
                const apiRates = data?.data ?? [];
                if (apiRates.length > 0) {
                    const sorted = [...apiRates].sort(
                        (a, b) => Number(a.cost) - Number(b.cost),
                    );
                    const reg = sorted[0];
                    const exp = sorted[sorted.length - 1];
                    const fallback = calculateIndonesianShipping(
                        addr.province,
                        totalQty,
                    );

                    setRates([
                        {
                            tier: "reguler",
                            courier_code: reg.courier_code,
                            courier_name: "Reguler",
                            courier_detail: reg.courier_name,
                            eta: fallback[0].eta,
                            cost: Number(reg.cost),
                            quote_token: reg.quote_token,
                        },
                        {
                            tier: "express",
                            courier_code: exp.courier_code,
                            courier_name: "Express",
                            courier_detail: exp.courier_name,
                            eta: fallback[1].eta,
                            cost:
                                Number(exp.cost) > Number(reg.cost)
                                    ? Number(exp.cost)
                                    : Math.round(Number(reg.cost) * 1.65),
                            quote_token: exp.quote_token,
                        },
                    ]);
                } else {
                    setRates(
                        calculateIndonesianShipping(addr.province, totalQty),
                    );
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setRates(
                        calculateIndonesianShipping(addr.province, totalQty),
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setRatesLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [
        form.data.address.province,
        form.data.address.regency,
        form.data.address.district,
        totalQty,
    ]);

    useEffect(() => {
        if (!rates.length) return;
        const chosen = rates.find((r) => r.tier === selectedTier) || rates[0];
        setSelectedRate(chosen);
        form.setData((prev) => ({
            ...prev,
            quote_token: chosen.quote_token,
            shipping_courier: `${chosen.courier_name} (${chosen.courier_detail})`,
            shipping_cost: chosen.cost,
        }));
    }, [rates, selectedTier]);

    function changeQuantity(item, delta) {
        const next = Number(item.quantity || 1) + delta;
        if (next < 1 || next > 20 || busyQtyId === item.id) return;
        setBusyQtyId(item.id);
        router.patch(
            route("cart.update", item.id),
            { quantity: next },
            {
                preserveScroll: true,
                onFinish: () => setBusyQtyId(null),
            },
        );
    }

    function persistAddresses(list) {
        setSavedAddresses(list);
        if (typeof window !== "undefined") {
            window.localStorage.setItem(storageKey, JSON.stringify(list));
            window.localStorage.setItem(
                "nusaluxe_saved_addresses",
                JSON.stringify(list),
            );
        }
    }

    function openNewAddressForm() {
        setProvId("");
        setRegId("");
        setDistId("");
        setVillId("");
        setAddrForm({
            recipient_name: user?.name ?? "",
            phone: user?.phone ?? "",
            province: "",
            regency: "",
            district: "",
            village: "",
            postal_code: "",
            street_address: "",
            landmark: "",
            label_type: "Rumah",
            is_default: savedAddresses.length === 0,
        });
        setModalView("form");
    }

    function saveNewAddress(e) {
        e.preventDefault();
        const fullStreet = [addrForm.street_address, addrForm.landmark]
            .filter(Boolean)
            .join(" — ");

        const payload = {
            recipient_name: addrForm.recipient_name,
            phone: addrForm.phone,
            street_address: fullStreet,
            destination_id: villId || distId || regId || "ID-WIL",
            province: addrForm.province,
            regency: addrForm.regency,
            district: addrForm.district,
            village: addrForm.village,
            postal_code: addrForm.postal_code,
            label_type: addrForm.label_type,
            is_default: addrForm.is_default,
        };

        const tempAddr = {
            ...payload,
            id: `addr-${Date.now()}`,
        };

        const baseList = addrForm.is_default
            ? savedAddresses.map((a) => ({ ...a, is_default: false }))
            : savedAddresses;
        persistAddresses([tempAddr, ...baseList]);
        applyAddressToCheckout(tempAddr);
        setAddressModalOpen(false);

        if (
            typeof route === "function" &&
            route().has("checkout.addresses.store")
        ) {
            router.post(route("checkout.addresses.store"), payload, {
                preserveScroll: true,
                onSuccess: () => {
                    setStatusAlert({
                        type: "success",
                        message:
                            "Alamat berhasil disimpan permanen. Sewaktu-waktu pesan lagi tinggal klik alamat ini.",
                    });
                },
            });
        } else {
            setStatusAlert({
                type: "success",
                message:
                    "Alamat berhasil disimpan. Sewaktu-waktu pesan lagi tinggal klik alamat ini.",
            });
        }
    }

    function handleSetDefaultAddress(addr, e) {
        e.stopPropagation();
        const updated = savedAddresses.map((a) => ({
            ...a,
            is_default: a.id === addr.id,
        }));
        persistAddresses(updated);
        applyAddressToCheckout({ ...addr, is_default: true });
    }

    function handleDeleteAddress(id, e) {
        e.stopPropagation();
        const updated = savedAddresses.filter((a) => a.id !== id);
        persistAddresses(updated);
        if (updated.length === 0) {
            setModalView("form");
        }

        if (
            typeof id === "number" &&
            typeof route === "function" &&
            route().has("checkout.addresses.destroy")
        ) {
            router.delete(route("checkout.addresses.destroy", id), {
                preserveScroll: true,
            });
        }
    }

    function applyAddressToCheckout(addr) {
        const formatted = [
            addr.street_address,
            addr.village ? `Desa/Kel. ${addr.village}` : "",
            addr.district ? `Kec. ${addr.district}` : "",
            addr.regency,
            addr.province,
            addr.postal_code,
        ]
            .filter(Boolean)
            .join(", ");

        form.setData((prev) => ({
            ...prev,
            shipping_address: `${addr.recipient_name} (${addr.phone}) — ${formatted}`,
            address: {
                recipient_name: addr.recipient_name,
                phone: addr.phone,
                street_address: addr.street_address,
                destination_id: addr.destination_id || "ID-SAVED",
                province: addr.province,
                regency: addr.regency,
                district: addr.district,
                village: addr.village,
                postal_code: addr.postal_code,
                is_default: Boolean(addr.is_default),
            },
        }));
    }

    const activeAddr = form.data.address;
    const isAddressSelected = Boolean(
        activeAddr.recipient_name &&
        activeAddr.province &&
        activeAddr.regency &&
        activeAddr.street_address,
    );

    async function confirmPaymentOnServer(invoiceNumber, result = {}) {
        try {
            const { data } = await axios.post(
                route("midtrans.confirm"),
                {
                    invoice_number: invoiceNumber,
                    transaction_status:
                        result.transaction_status || "settlement",
                    payment_type: result.payment_type || "midtrans_snap",
                },
                { headers: { Accept: "application/json" } },
            );
            setStatusAlert({
                type: "success",
                message:
                    "Simulasi pembayaran berhasil! Mengalihkan ke Pesanan Saya...",
            });
            router.visit(data?.redirect_url || route("akun.index"));
        } catch {
            router.visit(route("akun.index"));
        }
    }

    async function submitOrder(e) {
        e.preventDefault();
        setStatusAlert(null);

        if (!isAddressSelected) {
            setStatusAlert({
                type: "error",
                message:
                    "Mohon pilih atau isi alamat pengiriman terlebih dahulu.",
            });
            return;
        }

        if (!selectedRate) {
            setStatusAlert({
                type: "error",
                message:
                    "Mohon tunggu tarif pengiriman selesai dihitung sebelum membuat pesanan.",
            });
            return;
        }

        const formattedAddr = [
            activeAddr.street_address,
            activeAddr.village ? `Desa/Kel. ${activeAddr.village}` : "",
            activeAddr.district ? `Kec. ${activeAddr.district}` : "",
            activeAddr.regency,
            activeAddr.province,
            activeAddr.postal_code,
        ]
            .filter(Boolean)
            .join(", ");

        const payload = {
            cart_ids: effectiveCartIds,
            quote_token: selectedRate.quote_token || `MANUAL-${Date.now()}`,
            shipping_courier: `${selectedRate.courier_name} (${selectedRate.courier_detail})`,
            shipping_cost: Number(selectedRate.cost ?? 0),
            payment_method: paymentMethod,
            shipping_address: `${activeAddr.recipient_name} (${activeAddr.phone}) — ${formattedAddr}`,
            buyer_notes: buyerNote,
            address: {
                recipient_name: activeAddr.recipient_name,
                phone: activeAddr.phone,
                street_address: activeAddr.street_address,
                destination_id: activeAddr.destination_id || "ID-REG",
                province: activeAddr.province,
                regency: activeAddr.regency,
                district: activeAddr.district,
                village: activeAddr.village,
                postal_code: activeAddr.postal_code,
                is_default: Boolean(activeAddr.is_default),
            },
        };

        setSubmittingPay(true);
        try {
            const { data } = await axios.post(
                route("checkout.store"),
                payload,
                {
                    headers: { Accept: "application/json" },
                },
            );

            if (data?.is_cod) {
                setStatusAlert({
                    type: "success",
                    message:
                        "Pesanan COD berhasil dibuat! Mengalihkan ke Pesanan Saya...",
                });
                router.visit(data.redirect_url || route("akun.index"));
                return;
            }

            if (
                data?.snap_token &&
                typeof window !== "undefined" &&
                window.snap
            ) {
                window.snap.pay(data.snap_token, {
                    onSuccess: (result) => {
                        confirmPaymentOnServer(data.invoice_number, result);
                    },
                    onPending: () => {
                        setStatusAlert({
                            type: "success",
                            message:
                                "Menunggu penyelesaian pembayaran. Anda dapat melanjutkan di halaman Pesanan Saya.",
                        });
                        router.visit(data.redirect_url || route("akun.index"));
                    },
                    onError: () => {
                        setStatusAlert({
                            type: "error",
                            message:
                                "Simulasi pembayaran Midtrans gagal. Silakan coba lagi.",
                        });
                        setSubmittingPay(false);
                    },
                    onClose: () => {
                        setStatusAlert({
                            type: "success",
                            message:
                                "Pesanan tersimpan. Popup pembayaran ditutup, mengalihkan ke halaman Pesanan Saya...",
                        });
                        router.visit(data.redirect_url || route("akun.index"));
                    },
                });
                return;
            }

            if (data?.snap_error) {
                setStatusAlert({
                    type: "error",
                    message: `Midtrans: ${data.snap_error}`,
                });
                setSubmittingPay(false);
                return;
            }

            router.visit(data?.redirect_url || route("akun.index"));
        } catch (err) {
            const serverErrors = err?.response?.data?.errors;
            const firstErr = serverErrors
                ? Object.values(serverErrors).flat()[0]
                : err?.response?.data?.message;
            setStatusAlert({
                type: "error",
                message:
                    firstErr ||
                    "Pesanan gagal diproses oleh server. Periksa kembali kelengkapan alamat & konfigurasi Midtrans.",
            });
            setSubmittingPay(false);
        }
    }

    const serverErrorList = Object.values(form.errors || {}).flat();
    const isCodSelected = paymentMethod.includes("COD");

    return (
        <>
            <Head title="Checkout — Nusaluxe" />

            <div
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                className="min-h-screen w-full bg-[#FAF8F5] pb-28 text-[#141414]"
            >
                {/* HEADER FULL-WIDTH SELARAS LANDING PAGE */}
                <header className="sticky top-0 z-30 w-full border-b border-[#EEEEEE] bg-white">
                    <div className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between px-5 sm:px-10 xl:px-14">
                        <div className="flex items-center gap-4">
                            <Link
                                href={route("cart.index")}
                                className="rounded-full border border-[#E5DFD5] p-2 text-[#141414] hover:bg-[#FAF8F5]"
                            >
                                <ArrowLeft className="h-4 w-4" />
                            </Link>
                            <Link
                                href="/"
                                style={{ fontFamily: "'Oswald', sans-serif" }}
                                className="text-2xl font-bold uppercase tracking-[0.14em] text-[#141414] sm:text-3xl"
                            >
                                NUSALUXE
                            </Link>
                            <span className="hidden h-5 w-px bg-[#DFD8CC] sm:inline-block" />
                            <span className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-[#9A7638] sm:inline-block">
                                Checkout Pesanan
                            </span>
                        </div>

                        <Link
                            href={route("akun.index")}
                            className="rounded-full border border-[#E2DBD0] bg-white px-4 py-2 text-xs font-semibold text-[#141414] hover:border-[#B89352]"
                        >
                            Profil &amp; Alamat Saya
                        </Link>
                    </div>
                </header>

                <form
                    onSubmit={submitOrder}
                    className="mx-auto w-full max-w-[1440px] px-5 pt-6 sm:px-10 xl:px-14"
                >
                    {/* BANNER NOTIFIKASI BERHASIL / GAGAL */}
                    {(statusAlert || serverErrorList.length > 0) && (
                        <div
                            className={`mb-5 flex items-start gap-3 rounded-2xl border p-4 text-xs font-medium ${
                                statusAlert?.type === "success"
                                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                                    : "border-red-300 bg-red-50 text-red-900"
                            }`}
                        >
                            {statusAlert?.type === "success" ? (
                                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                            ) : (
                                <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
                            )}
                            <div className="space-y-1">
                                <p className="font-bold">
                                    {statusAlert?.type === "success"
                                        ? "Berhasil"
                                        : "Perhatian"}
                                </p>
                                <p>
                                    {statusAlert?.message || serverErrorList[0]}
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="grid gap-6 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_440px]">
                        {/* KOLOM KIRI: ALAMAT, PRODUK, PENGIRIMAN, METODE PEMBAYARAN */}
                        <div className="space-y-4">
                            {/* 1. ALAMAT PENGIRIMAN */}
                            <div className="relative overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white p-5 shadow-2xs sm:p-6">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setModalView(
                                                savedAddresses.length > 0
                                                    ? "list"
                                                    : "form",
                                            );
                                            setAddressModalOpen(true);
                                        }}
                                        className="flex flex-1 items-start gap-3.5 text-left"
                                    >
                                        <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#9A7638]" />
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-bold text-[#141414]">
                                                    Alamat Pengiriman
                                                </span>
                                                {isAddressSelected &&
                                                    activeAddr.is_default && (
                                                        <span className="rounded-full bg-[#141414] px-2.5 py-0.5 text-[10px] font-bold text-[#E5C890]">
                                                            Utama
                                                        </span>
                                                    )}
                                            </div>

                                            {isAddressSelected ? (
                                                <div className="mt-1.5 space-y-0.5">
                                                    <p className="text-xs font-bold text-[#141414]">
                                                        {
                                                            activeAddr.recipient_name
                                                        }{" "}
                                                        • {activeAddr.phone}
                                                    </p>
                                                    <p className="text-xs leading-relaxed text-[#5C5751]">
                                                        {
                                                            activeAddr.street_address
                                                        }
                                                        {activeAddr.village
                                                            ? `, Kel. ${activeAddr.village}`
                                                            : ""}
                                                        {activeAddr.district
                                                            ? `, Kec. ${activeAddr.district}`
                                                            : ""}
                                                        {activeAddr.regency
                                                            ? `, ${activeAddr.regency}`
                                                            : ""}
                                                        {activeAddr.province
                                                            ? `, ${activeAddr.province}`
                                                            : ""}{" "}
                                                        {activeAddr.postal_code}
                                                    </p>
                                                </div>
                                            ) : (
                                                <p className="mt-1 text-xs font-semibold text-[#9A7638]">
                                                    Klik untuk pilih atau tambah
                                                    alamat pengiriman
                                                </p>
                                            )}
                                        </div>
                                    </button>

                                    <div className="flex shrink-0 items-center gap-2">
                                        {savedAddresses.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setModalView("list");
                                                    setAddressModalOpen(true);
                                                }}
                                                className="rounded-full border border-[#DED7CC] px-3 py-1.5 text-[11px] font-semibold text-[#141414] hover:border-[#141414]"
                                            >
                                                Ganti ({savedAddresses.length})
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                openNewAddressForm();
                                                setAddressModalOpen(true);
                                            }}
                                            className="rounded-full bg-[#FAF6EE] border border-[#E0D3BC] px-3 py-1.5 text-[11px] font-bold text-[#9A7638] hover:bg-[#141414] hover:text-white transition-colors"
                                        >
                                            + Alamat Baru
                                        </button>
                                    </div>
                                </div>

                                <div
                                    className="absolute bottom-0 left-0 right-0 h-1"
                                    style={{
                                        backgroundImage:
                                            "repeating-linear-gradient(45deg, #141414 0, #141414 14px, transparent 14px, transparent 22px, #B89352 22px, #B89352 36px, transparent 36px, transparent 44px)",
                                    }}
                                />
                            </div>

                            {/* 2. PRODUK + JUMLAH + CATATAN + OPSI PENGIRIMAN */}
                            <section className="space-y-4 rounded-3xl border border-[#E6DFD3] bg-white p-5 shadow-2xs sm:p-6">
                                <div className="divide-y divide-[#F2ECE1]">
                                    {cartItems.map((item) => {
                                        const unitPrice = priceFor(item);
                                        const qty = Number(item.quantity || 1);
                                        const isBusy = busyQtyId === item.id;

                                        return (
                                            <div
                                                key={item.id}
                                                className="py-3.5 first:pt-0"
                                            >
                                                <div className="mb-2.5 flex items-center gap-2">
                                                    <span className="rounded bg-[#141414] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E5C890]">
                                                        Atelier
                                                    </span>
                                                    <span className="text-xs font-bold text-[#141414]">
                                                        {item.product?.shop
                                                            ?.name ||
                                                            "Nusaluxe Boutique"}
                                                    </span>
                                                </div>

                                                <div className="flex items-start gap-4">
                                                    <img
                                                        src={
                                                            item.product
                                                                ?.image_url
                                                        }
                                                        alt={item.product?.name}
                                                        className="h-24 w-20 shrink-0 rounded-xl border border-[#EFE9DE] bg-[#FAF8F5] object-cover"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-bold text-[#141414]">
                                                            {item.product?.name}
                                                        </p>
                                                        <p className="mt-0.5 text-xs text-[#76716B]">
                                                            Ukuran:{" "}
                                                            <strong className="text-[#141414]">
                                                                {item.standard_size ||
                                                                    "Custom Tailor"}
                                                            </strong>
                                                        </p>

                                                        <div className="mt-3 flex items-center justify-between gap-2">
                                                            <span className="text-sm font-extrabold text-[#9A7638]">
                                                                {money(
                                                                    unitPrice,
                                                                )}
                                                            </span>

                                                            <div className="inline-flex items-center rounded-lg border border-[#DCD3C4] bg-[#FAF8F5]">
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        qty <=
                                                                            1 ||
                                                                        isBusy
                                                                    }
                                                                    onClick={() =>
                                                                        changeQuantity(
                                                                            item,
                                                                            -1,
                                                                        )
                                                                    }
                                                                    className="px-2.5 py-1.5 text-[#141414] hover:bg-[#EAE3D5] disabled:opacity-30"
                                                                >
                                                                    <Minus className="h-3.5 w-3.5" />
                                                                </button>
                                                                <span className="min-w-[30px] text-center text-xs font-bold text-[#141414]">
                                                                    {qty}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        qty >=
                                                                            20 ||
                                                                        isBusy
                                                                    }
                                                                    onClick={() =>
                                                                        changeQuantity(
                                                                            item,
                                                                            1,
                                                                        )
                                                                    }
                                                                    className="px-2.5 py-1.5 text-[#141414] hover:bg-[#EAE3D5] disabled:opacity-30"
                                                                >
                                                                    <Plus className="h-3.5 w-3.5" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="flex items-center justify-between gap-3 border-b border-t border-[#F2ECE1] py-3.5">
                                    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#141414]">
                                        <MessageSquareText className="h-4 w-4 text-[#76716B]" />
                                        Pesan untuk Penjual
                                    </span>
                                    <input
                                        type="text"
                                        value={buyerNote}
                                        onChange={(e) =>
                                            setBuyerNote(e.target.value)
                                        }
                                        placeholder="Tinggalkan catatan ukuran atau pengiriman..."
                                        className="w-full max-w-md border-none bg-transparent text-right text-xs text-[#141414] placeholder-[#9E978E] focus:outline-none"
                                    />
                                </div>

                                {/* Opsi Pengiriman */}
                                <div className="space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-[#141414]">
                                            Opsi Pengiriman
                                        </span>
                                        {activeAddr.regency && (
                                            <span className="text-[11px] font-semibold text-[#9A7638]">
                                                Ke {activeAddr.regency}
                                            </span>
                                        )}
                                    </div>

                                    {!isAddressSelected ? (
                                        <p className="rounded-xl bg-[#FAF8F5] p-3.5 text-xs text-[#76716B]">
                                            Pilih alamat pengiriman di atas
                                            untuk melihat tarif{" "}
                                            <strong>Reguler</strong> dan{" "}
                                            <strong>Express</strong> sesuai kota
                                            tujuan Anda.
                                        </p>
                                    ) : ratesLoading ? (
                                        <p className="animate-pulse text-xs font-semibold text-[#9A7638]">
                                            Menghitung tarif pengiriman...
                                        </p>
                                    ) : (
                                        <div className="grid gap-2.5 sm:grid-cols-2">
                                            {rates.map((rate) => {
                                                const active =
                                                    selectedTier === rate.tier;
                                                return (
                                                    <button
                                                        key={rate.tier}
                                                        type="button"
                                                        onClick={() =>
                                                            setSelectedTier(
                                                                rate.tier,
                                                            )
                                                        }
                                                        className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all ${
                                                            active
                                                                ? "border-[#141414] bg-[#FAF6EE]"
                                                                : "border-[#E6DFD3] bg-white hover:border-[#B89352]"
                                                        }`}
                                                    >
                                                        <div className="flex items-start gap-2.5">
                                                            <span
                                                                className={`mt-0.5 flex h-4 w-4 items-center justify-center rounded-full border ${
                                                                    active
                                                                        ? "border-[#141414] bg-[#141414] text-[#E5C890]"
                                                                        : "border-[#C8BFB0]"
                                                                }`}
                                                            >
                                                                {active && (
                                                                    <Check className="h-2.5 w-2.5" />
                                                                )}
                                                            </span>
                                                            <div>
                                                                <div className="flex items-center gap-1.5">
                                                                    {rate.tier ===
                                                                    "express" ? (
                                                                        <Zap className="h-3.5 w-3.5 text-[#9A7638]" />
                                                                    ) : (
                                                                        <Truck className="h-3.5 w-3.5 text-[#5C5751]" />
                                                                    )}
                                                                    <span className="text-xs font-bold text-[#141414]">
                                                                        {
                                                                            rate.courier_name
                                                                        }
                                                                    </span>
                                                                </div>
                                                                <p className="text-[11px] text-[#5C5751]">
                                                                    {
                                                                        rate.courier_detail
                                                                    }
                                                                </p>
                                                                <p className="mt-0.5 text-[10px] text-[#76716B]">
                                                                    Tiba:{" "}
                                                                    {rate.eta}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <span className="text-xs font-extrabold text-[#141414]">
                                                            {money(rate.cost)}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </section>

                            {/* 3. METODE PEMBAYARAN (MIDTRANS SNAP & COD) */}
                            <section className="space-y-3 rounded-3xl border border-[#E6DFD3] bg-white p-5 shadow-2xs sm:p-6">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-sm font-bold text-[#141414]">
                                        Metode Pembayaran
                                    </h2>
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A7638]">
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                        {isCodSelected
                                            ? "Bayar Tunai ke Kurir"
                                            : "Midtrans Sandbox Terintegrasi"}
                                    </span>
                                </div>

                                <div className="grid gap-2.5 sm:grid-cols-2">
                                    {[
                                        "Midtrans Snap (VA / QRIS / Kartu)",
                                        "COD (Bayar di Tempat)",
                                    ].map((method) => {
                                        const isSelected =
                                            paymentMethod === method;
                                        const isCodOption =
                                            method.includes("COD");
                                        return (
                                            <button
                                                key={method}
                                                type="button"
                                                onClick={() => {
                                                    setPaymentMethod(method);
                                                    form.setData(
                                                        "payment_method",
                                                        method,
                                                    );
                                                }}
                                                className={`flex items-center justify-between rounded-xl border p-3.5 text-left text-xs font-semibold transition-all ${
                                                    isSelected
                                                        ? "border-[#141414] bg-[#FAF6EE] text-[#141414]"
                                                        : "border-[#E6DFD3] text-[#5C5751]"
                                                }`}
                                            >
                                                <span className="flex items-center gap-2">
                                                    {isCodOption ? (
                                                        <Banknote className="h-4 w-4 text-[#9A7638]" />
                                                    ) : (
                                                        <CreditCard className="h-4 w-4 text-[#9A7638]" />
                                                    )}
                                                    <span>{method}</span>
                                                </span>
                                                {isSelected && (
                                                    <Check className="h-4 w-4 text-[#9A7638]" />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        </div>

                        {/* KOLOM KANAN: RINGKASAN & TOMBOL BAYAR */}
                        <aside className="h-fit space-y-4 rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-2xs">
                            <h2 className="text-base font-bold text-[#141414]">
                                Rincian Pembayaran
                            </h2>

                            <div className="space-y-2.5 text-xs">
                                <div className="flex justify-between text-[#5C5751]">
                                    <span>
                                        Subtotal Pesanan ({totalQty} barang)
                                    </span>
                                    <span className="font-semibold text-[#141414]">
                                        {money(subtotal)}
                                    </span>
                                </div>
                                <div className="flex justify-between text-[#5C5751]">
                                    <span>
                                        Subtotal Pengiriman (
                                        {selectedTier === "express"
                                            ? "Express"
                                            : "Reguler"}
                                        )
                                    </span>
                                    <span className="font-semibold text-[#141414]">
                                        {selectedRate
                                            ? money(shippingCost)
                                            : "Rp 0"}
                                    </span>
                                </div>
                            </div>

                            <div className="border-t border-[#F2ECE1] pt-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-bold text-[#141414]">
                                        Total Pembayaran
                                    </span>
                                    <span className="text-lg font-extrabold text-[#9A7638]">
                                        {money(subtotal + shippingCost)}
                                    </span>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={
                                    submittingPay ||
                                    !isAddressSelected ||
                                    !selectedRate
                                }
                                className="w-full rounded-full bg-[#141414] py-4 text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#B89352] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {submittingPay
                                    ? "Memproses..."
                                    : isCodSelected
                                      ? "Buat Pesanan COD"
                                      : "Bayar Sekarang"}
                            </button>

                            <p className="text-[11px] leading-relaxed text-[#76716B]">
                                {isCodSelected
                                    ? "Pembayaran dilakukan secara tunai langsung kepada kurir saat paket tiba di alamat Anda."
                                    : "Dengan menekan tombol di atas, jendela pembayaran Midtrans akan terbuka untuk simulasi transaksi instan."}
                            </p>
                        </aside>
                    </div>
                </form>

                {/* MODAL PILIH ALAMAT TERSIMPAN / TAMBAH ALAMAT BARU */}
                {addressModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center">
                        <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-[#F7F4EE] shadow-2xl sm:rounded-3xl">
                            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E6DFD3] bg-white px-5 py-4">
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setAddressModalOpen(false)
                                        }
                                        className="text-[#141414]"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                    <h3 className="text-base font-bold text-[#141414]">
                                        {modalView === "form"
                                            ? "Alamat Baru"
                                            : `Alamat Tersimpan (${savedAddresses.length})`}
                                    </h3>
                                </div>
                                {modalView === "list" ? (
                                    <button
                                        type="button"
                                        onClick={openNewAddressForm}
                                        className="rounded-full bg-[#141414] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#9A7638]"
                                    >
                                        + Alamat Baru
                                    </button>
                                ) : (
                                    savedAddresses.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setModalView("list")}
                                            className="text-xs font-bold text-[#9A7638] hover:underline"
                                        >
                                            ← Pilih Alamat Tersimpan
                                        </button>
                                    )
                                )}
                            </div>

                            {modalView === "list" ? (
                                <div className="space-y-3 p-4">
                                    {savedAddresses.map((addr) => {
                                        const isCurrentlyUsed =
                                            activeAddr.street_address ===
                                                addr.street_address &&
                                            activeAddr.regency === addr.regency;

                                        return (
                                            <div
                                                key={addr.id}
                                                onClick={() => {
                                                    applyAddressToCheckout(
                                                        addr,
                                                    );
                                                    setAddressModalOpen(false);
                                                }}
                                                className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                                                    isCurrentlyUsed
                                                        ? "border-[#141414] bg-[#FAF6EE]"
                                                        : "border-[#E6DFD3] bg-white hover:border-[#141414]"
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-bold text-[#141414]">
                                                            {
                                                                addr.recipient_name
                                                            }{" "}
                                                            |{" "}
                                                            <span className="font-normal text-[#6E675F]">
                                                                {addr.phone}
                                                            </span>
                                                        </span>
                                                        {addr.label_type && (
                                                            <span className="rounded bg-[#EFE8DB] px-2 py-0.5 text-[10px] font-semibold text-[#5C5751]">
                                                                {
                                                                    addr.label_type
                                                                }
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="flex items-center gap-1.5">
                                                        {addr.is_default ? (
                                                            <span className="rounded bg-[#141414] px-2 py-0.5 text-[10px] font-bold text-[#E5C890]">
                                                                Utama
                                                            </span>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={(e) =>
                                                                    handleSetDefaultAddress(
                                                                        addr,
                                                                        e,
                                                                    )
                                                                }
                                                                className="rounded border border-[#DED7CC] px-2 py-0.5 text-[10px] font-semibold text-[#5C5751] hover:border-[#141414]"
                                                            >
                                                                Jadikan Utama
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={(e) =>
                                                                handleDeleteAddress(
                                                                    addr.id,
                                                                    e,
                                                                )
                                                            }
                                                            className="rounded p-1 text-red-600 hover:bg-red-50"
                                                            title="Hapus Alamat"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                </div>

                                                <p className="mt-1.5 text-xs leading-relaxed text-[#5C5751]">
                                                    {addr.street_address}
                                                    {addr.village
                                                        ? `, Kel. ${addr.village}`
                                                        : ""}
                                                    {addr.district
                                                        ? `, Kec. ${addr.district}`
                                                        : ""}
                                                    {addr.regency
                                                        ? `, ${addr.regency}`
                                                        : ""}
                                                    {addr.province
                                                        ? `, ${addr.province}`
                                                        : ""}{" "}
                                                    {addr.postal_code}
                                                </p>

                                                {isCurrentlyUsed && (
                                                    <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#9A7638]">
                                                        <Check className="h-3.5 w-3.5" />
                                                        Dipilih untuk pesanan
                                                        ini
                                                    </p>
                                                )}
                                            </div>
                                        );
                                    })}

                                    <button
                                        type="button"
                                        onClick={openNewAddressForm}
                                        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#B89352] bg-white py-3.5 text-xs font-bold text-[#9A7638] hover:bg-[#FAF6EE]"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Tambah Alamat Pengiriman Baru
                                    </button>
                                </div>
                            ) : (
                                <form
                                    onSubmit={saveNewAddress}
                                    className="space-y-3.5 p-4"
                                >
                                    <div className="space-y-3 rounded-2xl border border-[#E6DFD3] bg-white p-4">
                                        <p className="text-xs font-bold text-[#141414]">
                                            Alamat
                                        </p>

                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <div>
                                                <label className="mb-1 block text-[11px] font-medium text-[#76716B]">
                                                    Provinsi
                                                </label>
                                                <select
                                                    required
                                                    value={provId}
                                                    onChange={(e) => {
                                                        const id =
                                                            e.target.value;
                                                        const found =
                                                            provinces.find(
                                                                (p) =>
                                                                    String(
                                                                        p.id,
                                                                    ) === id,
                                                            );
                                                        setProvId(id);
                                                        setRegId("");
                                                        setDistId("");
                                                        setVillId("");
                                                        setAddrForm({
                                                            ...addrForm,
                                                            province:
                                                                found?.name ||
                                                                "",
                                                            regency: "",
                                                            district: "",
                                                            village: "",
                                                        });
                                                    }}
                                                    className="w-full rounded-xl border border-[#E0D8C8] bg-white px-3 py-2.5 text-xs font-medium focus:border-[#141414] focus:outline-none"
                                                >
                                                    <option value="">
                                                        Pilih Provinsi
                                                    </option>
                                                    {provinces.map((p) => (
                                                        <option
                                                            key={p.id}
                                                            value={p.id}
                                                        >
                                                            {p.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="mb-1 block text-[11px] font-medium text-[#76716B]">
                                                    Kabupaten / Kota
                                                </label>
                                                <select
                                                    required
                                                    disabled={!provId}
                                                    value={regId}
                                                    onChange={(e) => {
                                                        const id =
                                                            e.target.value;
                                                        const found =
                                                            regencies.find(
                                                                (r) =>
                                                                    String(
                                                                        r.id,
                                                                    ) === id,
                                                            );
                                                        setRegId(id);
                                                        setDistId("");
                                                        setVillId("");
                                                        setAddrForm({
                                                            ...addrForm,
                                                            regency:
                                                                found?.name ||
                                                                "",
                                                            district: "",
                                                            village: "",
                                                        });
                                                    }}
                                                    className="w-full rounded-xl border border-[#E0D8C8] bg-white px-3 py-2.5 text-xs font-medium focus:border-[#141414] focus:outline-none disabled:bg-[#F5F2EC]"
                                                >
                                                    <option value="">
                                                        Pilih Kabupaten/Kota
                                                    </option>
                                                    {regencies.map((r) => (
                                                        <option
                                                            key={r.id}
                                                            value={r.id}
                                                        >
                                                            {r.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <div>
                                                <label className="mb-1 block text-[11px] font-medium text-[#76716B]">
                                                    Kecamatan
                                                </label>
                                                <select
                                                    required
                                                    disabled={!regId}
                                                    value={distId}
                                                    onChange={(e) => {
                                                        const id =
                                                            e.target.value;
                                                        const found =
                                                            districts.find(
                                                                (d) =>
                                                                    String(
                                                                        d.id,
                                                                    ) === id,
                                                            );
                                                        setDistId(id);
                                                        setVillId("");
                                                        setAddrForm({
                                                            ...addrForm,
                                                            district:
                                                                found?.name ||
                                                                "",
                                                            village: "",
                                                        });
                                                    }}
                                                    className="w-full rounded-xl border border-[#E0D8C8] bg-white px-3 py-2.5 text-xs font-medium focus:border-[#141414] focus:outline-none disabled:bg-[#F5F2EC]"
                                                >
                                                    <option value="">
                                                        Pilih Kecamatan
                                                    </option>
                                                    {districts.map((d) => (
                                                        <option
                                                            key={d.id}
                                                            value={d.id}
                                                        >
                                                            {d.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="mb-1 block text-[11px] font-medium text-[#76716B]">
                                                    Desa / Kelurahan
                                                </label>
                                                <select
                                                    required
                                                    disabled={!distId}
                                                    value={villId}
                                                    onChange={(e) => {
                                                        const id =
                                                            e.target.value;
                                                        const found =
                                                            villages.find(
                                                                (v) =>
                                                                    String(
                                                                        v.id,
                                                                    ) === id,
                                                            );
                                                        setVillId(id);
                                                        setAddrForm({
                                                            ...addrForm,
                                                            village:
                                                                found?.name ||
                                                                "",
                                                            postal_code:
                                                                addrForm.postal_code ||
                                                                String(
                                                                    id,
                                                                ).slice(0, 5),
                                                        });
                                                    }}
                                                    className="w-full rounded-xl border border-[#E0D8C8] bg-white px-3 py-2.5 text-xs font-medium focus:border-[#141414] focus:outline-none disabled:bg-[#F5F2EC]"
                                                >
                                                    <option value="">
                                                        Pilih Desa/Kelurahan
                                                    </option>
                                                    {villages.map((v) => (
                                                        <option
                                                            key={v.id}
                                                            value={v.id}
                                                        >
                                                            {v.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-[#76716B]">
                                                Kode Pos
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={addrForm.postal_code}
                                                onChange={(e) =>
                                                    setAddrForm({
                                                        ...addrForm,
                                                        postal_code:
                                                            e.target.value,
                                                    })
                                                }
                                                placeholder="Masukkan Kode Pos"
                                                className="w-full rounded-xl border border-[#E0D8C8] px-3 py-2.5 text-xs focus:border-[#141414] focus:outline-none"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-[#76716B]">
                                                Nama Jalan, Gedung, No. Rumah
                                                &amp; Detail Patokan
                                            </label>
                                            <textarea
                                                required
                                                rows={2}
                                                value={addrForm.street_address}
                                                onChange={(e) =>
                                                    setAddrForm({
                                                        ...addrForm,
                                                        street_address:
                                                            e.target.value,
                                                    })
                                                }
                                                placeholder="Contoh: Jl. Gatot Subroto No. 12, Blok A, RT 02/RW 05"
                                                className="w-full rounded-xl border border-[#E0D8C8] px-3 py-2 text-xs focus:border-[#141414] focus:outline-none"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-3 rounded-2xl border border-[#E6DFD3] bg-white p-4">
                                        <p className="text-xs font-bold text-[#141414]">
                                            Informasi Penerima
                                        </p>
                                        <input
                                            type="text"
                                            required
                                            value={addrForm.recipient_name}
                                            onChange={(e) =>
                                                setAddrForm({
                                                    ...addrForm,
                                                    recipient_name:
                                                        e.target.value,
                                                })
                                            }
                                            placeholder="Nama Lengkap"
                                            className="w-full rounded-xl border border-[#E0D8C8] px-3 py-2.5 text-xs focus:border-[#141414] focus:outline-none"
                                        />
                                        <input
                                            type="tel"
                                            required
                                            value={addrForm.phone}
                                            onChange={(e) =>
                                                setAddrForm({
                                                    ...addrForm,
                                                    phone: e.target.value,
                                                })
                                            }
                                            placeholder="Nomor Telepon"
                                            className="w-full rounded-xl border border-[#E0D8C8] px-3 py-2.5 text-xs focus:border-[#141414] focus:outline-none"
                                        />
                                    </div>

                                    <div className="space-y-3 rounded-2xl border border-[#E6DFD3] bg-white p-4">
                                        <label className="flex cursor-pointer items-center justify-between">
                                            <span className="text-xs font-bold text-[#141414]">
                                                Atur sebagai Alamat Utama
                                            </span>
                                            <input
                                                type="checkbox"
                                                checked={addrForm.is_default}
                                                onChange={(e) =>
                                                    setAddrForm({
                                                        ...addrForm,
                                                        is_default:
                                                            e.target.checked,
                                                    })
                                                }
                                                className="h-4 w-4 accent-[#141414]"
                                            />
                                        </label>

                                        <div className="flex items-center justify-between border-t border-[#F2ECE1] pt-2">
                                            <span className="text-xs text-[#5C5751]">
                                                Tandai Sebagai:
                                            </span>
                                            <div className="flex items-center gap-2">
                                                {[
                                                    {
                                                        label: "Rumah",
                                                        icon: Home,
                                                    },
                                                    {
                                                        label: "Kantor",
                                                        icon: Briefcase,
                                                    },
                                                ].map(
                                                    ({ label, icon: Icon }) => (
                                                        <button
                                                            key={label}
                                                            type="button"
                                                            onClick={() =>
                                                                setAddrForm({
                                                                    ...addrForm,
                                                                    label_type:
                                                                        label,
                                                                })
                                                            }
                                                            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                                                                addrForm.label_type ===
                                                                label
                                                                    ? "border-[#141414] bg-[#141414] text-[#E5C890]"
                                                                    : "border-[#DCD3C4] text-[#5C5751]"
                                                            }`}
                                                        >
                                                            <Icon className="h-3.5 w-3.5" />
                                                            {label}
                                                        </button>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        className="w-full rounded-xl bg-[#141414] py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#9A7638]"
                                    >
                                        Simpan &amp; Gunakan Alamat
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
