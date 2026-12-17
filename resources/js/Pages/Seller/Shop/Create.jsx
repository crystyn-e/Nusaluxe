import React, { useEffect, useState } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import { ArrowLeft, ArrowUpRight, MapPin, Store } from "lucide-react";

const specialties = [
    { value: "designer", label: "Desainer busana" },
    { value: "tailor", label: "Penjahit / atelier" },
    { value: "ethnic_artisan", label: "Perajin busana etnik" },
];

const fieldClassName =
    "w-full rounded-xl border border-[#E2DBD0] bg-white px-4 py-3 text-sm text-[#141414] placeholder-[#A8A29E] shadow-2xs focus:border-[#B89352] focus:ring-2 focus:ring-[#B89352]/20 focus:outline-none";

const EMSIFA_BASE = "https://www.emsifa.com/api-wilayah-indonesia/api";

function FieldError({ message }) {
    return message ? (
        <p className="mt-1.5 text-xs text-red-700">{message}</p>
    ) : null;
}

export default function CreateShop() {
    const [provinces, setProvinces] = useState([]);
    const [regencies, setRegencies] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [villages, setVillages] = useState([]);

    const [selectedProvinceId, setSelectedProvinceId] = useState("");
    const [selectedRegencyId, setSelectedRegencyId] = useState("");
    const [selectedDistrictId, setSelectedDistrictId] = useState("");
    const [selectedVillageId, setSelectedVillageId] = useState("");

    const [provinceName, setProvinceName] = useState("");
    const [regencyName, setRegencyName] = useState("");
    const [districtName, setDistrictName] = useState("");
    const [villageName, setVillageName] = useState("");
    const [postalCode, setPostalCode] = useState("");
    const [streetAddress, setStreetAddress] = useState("");
    const [regionError, setRegionError] = useState("");

    const { data, setData, post, processing, errors } = useForm({
        name: "",
        specialty: "designer",
        city_id: "",
        city_name: "",
        description: "",
        portfolio_url: "",
    });

    // 1. Muat Daftar Provinsi
    useEffect(() => {
        let cancelled = false;
        fetch(`${EMSIFA_BASE}/provinces.json`)
            .then((res) => res.json())
            .then((list) => {
                if (!cancelled) {
                    setProvinces(Array.isArray(list) ? list : []);
                    setRegionError("");
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setRegionError("Gagal memuat daftar provinsi Indonesia.");
                }
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // 2. Muat Daftar Kabupaten / Kota
    useEffect(() => {
        if (!selectedProvinceId) {
            setRegencies([]);
            return;
        }
        let cancelled = false;
        fetch(`${EMSIFA_BASE}/regencies/${selectedProvinceId}.json`)
            .then((res) => res.json())
            .then((list) => {
                if (!cancelled) setRegencies(Array.isArray(list) ? list : []);
            })
            .catch(() => {
                if (!cancelled) setRegencies([]);
            });
        return () => {
            cancelled = true;
        };
    }, [selectedProvinceId]);

    // 3. Muat Daftar Kecamatan
    useEffect(() => {
        if (!selectedRegencyId) {
            setDistricts([]);
            return;
        }
        let cancelled = false;
        fetch(`${EMSIFA_BASE}/districts/${selectedRegencyId}.json`)
            .then((res) => res.json())
            .then((list) => {
                if (!cancelled) setDistricts(Array.isArray(list) ? list : []);
            })
            .catch(() => {
                if (!cancelled) setDistricts([]);
            });
        return () => {
            cancelled = true;
        };
    }, [selectedRegencyId]);

    // 4. Muat Daftar Kelurahan / Desa
    useEffect(() => {
        if (!selectedDistrictId) {
            setVillages([]);
            return;
        }
        let cancelled = false;
        fetch(`${EMSIFA_BASE}/villages/${selectedDistrictId}.json`)
            .then((res) => res.json())
            .then((list) => {
                if (!cancelled) setVillages(Array.isArray(list) ? list : []);
            })
            .catch(() => {
                if (!cancelled) setVillages([]);
            });
        return () => {
            cancelled = true;
        };
    }, [selectedDistrictId]);

    // Sinkronisasi city_id & city_name ke useForm setiap kali lokasi dipilih
    useEffect(() => {
        const activeId =
            selectedVillageId || selectedDistrictId || selectedRegencyId || "";
        const formattedLocation = [
            villageName,
            districtName,
            regencyName,
            provinceName,
            postalCode,
        ]
            .filter(Boolean)
            .join(", ");

        setData((prev) => ({
            ...prev,
            city_id: activeId,
            city_name: formattedLocation,
        }));
    }, [
        selectedVillageId,
        selectedDistrictId,
        selectedRegencyId,
        villageName,
        districtName,
        regencyName,
        provinceName,
        postalCode,
    ]);

    function handleProvinceChange(event) {
        const id = event.target.value;
        const found = provinces.find((item) => String(item.id) === String(id));
        setSelectedProvinceId(id);
        setProvinceName(found?.name ?? "");
        setSelectedRegencyId("");
        setRegencyName("");
        setSelectedDistrictId("");
        setDistrictName("");
        setSelectedVillageId("");
        setVillageName("");
        setPostalCode("");
    }

    function handleRegencyChange(event) {
        const id = event.target.value;
        const found = regencies.find((item) => String(item.id) === String(id));
        setSelectedRegencyId(id);
        setRegencyName(found?.name ?? "");
        setSelectedDistrictId("");
        setDistrictName("");
        setSelectedVillageId("");
        setVillageName("");
        setPostalCode("");
    }

    function handleDistrictChange(event) {
        const id = event.target.value;
        const found = districts.find((item) => String(item.id) === String(id));
        setSelectedDistrictId(id);
        setDistrictName(found?.name ?? "");
        setSelectedVillageId("");
        setVillageName("");
        setPostalCode("");
    }

    function handleVillageChange(event) {
        const id = event.target.value;
        const found = villages.find((item) => String(item.id) === String(id));
        setSelectedVillageId(id);
        setVillageName(found?.name ?? "");
        if (id && !postalCode) {
            setPostalCode(String(id).slice(0, 5));
        }
    }

    function submit(event) {
        event.preventDefault();
        post(route("seller.shops.store"));
    }

    return (
        <>
            <Head title="Buka Butik — Nusaluxe" />

            <main className="min-h-screen bg-[#FAF8F5] px-5 py-10 text-[#141414] selection:bg-[#B89352] selection:text-white sm:px-8 sm:py-16">
                <div className="mx-auto max-w-3xl">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#6E6962] transition-colors hover:text-[#9A7638]"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Kembali ke Nusaluxe
                    </Link>

                    <section className="mt-7 overflow-hidden rounded-3xl border border-[#E8DFD2] bg-white shadow-[0_24px_70px_-45px_rgba(20,20,20,0.3)]">
                        <div className="bg-[#F4EDE1] px-6 py-8 sm:px-10 sm:py-10">
                            <span className="inline-flex items-center gap-2 rounded-full border border-[#DFD5C5] bg-white/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9A7638]">
                                <Store className="h-3.5 w-3.5" />
                                Ruang Karya Nusantara
                            </span>
                            <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                                Buka butik di Nusaluxe
                            </h1>
                            <p className="mt-3 max-w-xl text-sm leading-6 text-[#625D55]">
                                Kenalkan karya glamour etnik Anda kepada pembeli
                                di seluruh Indonesia. Setelah pengajuan, tim
                                kurator akan meninjau butik sebelum etalase
                                ditayangkan.
                            </p>
                        </div>

                        <form
                            onSubmit={submit}
                            className="space-y-6 px-6 py-8 sm:px-10 sm:py-10"
                        >
                            <div className="grid gap-6 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="shop-name"
                                        className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5751]"
                                    >
                                        Nama butik / brand
                                    </label>
                                    <input
                                        id="shop-name"
                                        name="name"
                                        autoComplete="organization"
                                        value={data.name}
                                        onChange={(event) =>
                                            setData("name", event.target.value)
                                        }
                                        placeholder="Contoh: Tenun Senja Atelier"
                                        className={fieldClassName}
                                        required
                                    />
                                    <FieldError message={errors.name} />
                                </div>

                                <div>
                                    <label
                                        htmlFor="shop-specialty"
                                        className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5751]"
                                    >
                                        Bidang karya
                                    </label>
                                    <select
                                        id="shop-specialty"
                                        name="specialty"
                                        value={data.specialty}
                                        onChange={(event) =>
                                            setData(
                                                "specialty",
                                                event.target.value,
                                            )
                                        }
                                        className={fieldClassName}
                                    >
                                        {specialties.map((specialty) => (
                                            <option
                                                key={specialty.value}
                                                value={specialty.value}
                                            >
                                                {specialty.label}
                                            </option>
                                        ))}
                                    </select>
                                    <FieldError message={errors.specialty} />
                                </div>
                            </div>

                            {/* Blok Alamat Asal Pengiriman Toko (Full Dropdown Wilayah Indonesia) */}
                            <div className="space-y-4 rounded-2xl border border-[#E8DFD2] bg-[#FAF8F5] p-5">
                                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#5C5751]">
                                    <MapPin className="h-4 w-4 text-[#9A7638]" />
                                    Alamat Asal Pengiriman Toko
                                </div>

                                {regionError && (
                                    <FieldError message={regionError} />
                                )}

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label
                                            htmlFor="shop-province"
                                            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C5751]"
                                        >
                                            Provinsi *
                                        </label>
                                        <select
                                            id="shop-province"
                                            value={selectedProvinceId}
                                            onChange={handleProvinceChange}
                                            className={fieldClassName}
                                            required
                                        >
                                            <option value="">
                                                -- Pilih Provinsi --
                                            </option>
                                            {provinces.map((prov) => (
                                                <option
                                                    key={prov.id}
                                                    value={prov.id}
                                                >
                                                    {prov.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="shop-regency"
                                            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C5751]"
                                        >
                                            Kabupaten / Kota *
                                        </label>
                                        <select
                                            id="shop-regency"
                                            value={selectedRegencyId}
                                            onChange={handleRegencyChange}
                                            disabled={!selectedProvinceId}
                                            className={`${fieldClassName} disabled:bg-[#F2EFEA] disabled:opacity-70`}
                                            required
                                        >
                                            <option value="">
                                                -- Pilih Kabupaten / Kota --
                                            </option>
                                            {regencies.map((reg) => (
                                                <option
                                                    key={reg.id}
                                                    value={reg.id}
                                                >
                                                    {reg.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="shop-district"
                                            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C5751]"
                                        >
                                            Kecamatan *
                                        </label>
                                        <select
                                            id="shop-district"
                                            value={selectedDistrictId}
                                            onChange={handleDistrictChange}
                                            disabled={!selectedRegencyId}
                                            className={`${fieldClassName} disabled:bg-[#F2EFEA] disabled:opacity-70`}
                                            required
                                        >
                                            <option value="">
                                                -- Pilih Kecamatan --
                                            </option>
                                            {districts.map((dist) => (
                                                <option
                                                    key={dist.id}
                                                    value={dist.id}
                                                >
                                                    {dist.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="shop-village"
                                            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C5751]"
                                        >
                                            Kelurahan / Desa *
                                        </label>
                                        <select
                                            id="shop-village"
                                            value={selectedVillageId}
                                            onChange={handleVillageChange}
                                            disabled={!selectedDistrictId}
                                            className={`${fieldClassName} disabled:bg-[#F2EFEA] disabled:opacity-70`}
                                            required
                                        >
                                            <option value="">
                                                -- Pilih Kelurahan / Desa --
                                            </option>
                                            {villages.map((vill) => (
                                                <option
                                                    key={vill.id}
                                                    value={vill.id}
                                                >
                                                    {vill.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="shop-postal"
                                            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C5751]"
                                        >
                                            Kode Pos *
                                        </label>
                                        <input
                                            id="shop-postal"
                                            type="text"
                                            maxLength={5}
                                            value={postalCode}
                                            onChange={(event) =>
                                                setPostalCode(
                                                    event.target.value.replace(
                                                        /\D/g,
                                                        "",
                                                    ),
                                                )
                                            }
                                            placeholder="Contoh: 20111"
                                            className={fieldClassName}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="shop-street"
                                            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C5751]"
                                        >
                                            Detail Jalan / Gedung Atelier
                                        </label>
                                        <input
                                            id="shop-street"
                                            type="text"
                                            value={streetAddress}
                                            onChange={(event) =>
                                                setStreetAddress(
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Nama jalan, nomor ruko/studio"
                                            className={fieldClassName}
                                        />
                                    </div>
                                </div>

                                {data.city_id && (
                                    <p className="text-xs font-medium text-emerald-800">
                                        Titik asal ongkir terdeteksi:{" "}
                                        {data.city_name}
                                    </p>
                                )}
                                <FieldError message={errors.city_id} />
                                <FieldError message={errors.city_name} />
                            </div>

                            <div>
                                <label
                                    htmlFor="shop-description"
                                    className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5751]"
                                >
                                    Cerita dan keunikan butik
                                    <span className="ml-1 font-normal normal-case tracking-normal text-[#8C857B]">
                                        (opsional)
                                    </span>
                                </label>
                                <textarea
                                    id="shop-description"
                                    name="description"
                                    rows="4"
                                    value={data.description}
                                    onChange={(event) =>
                                        setData(
                                            "description",
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Ceritakan inspirasi, bahan, atau wastra Nusantara yang digunakan."
                                    className={fieldClassName}
                                />
                                <FieldError message={errors.description} />
                            </div>

                            <div>
                                <label
                                    htmlFor="shop-portfolio"
                                    className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5751]"
                                >
                                    Tautan portofolio
                                    <span className="ml-1 font-normal normal-case tracking-normal text-[#8C857B]">
                                        (opsional)
                                    </span>
                                </label>
                                <input
                                    id="shop-portfolio"
                                    name="portfolio_url"
                                    type="url"
                                    value={data.portfolio_url}
                                    onChange={(event) =>
                                        setData(
                                            "portfolio_url",
                                            event.target.value,
                                        )
                                    }
                                    placeholder="https://instagram.com/brand-anda"
                                    className={fieldClassName}
                                />
                                <FieldError message={errors.portfolio_url} />
                            </div>

                            <div className="rounded-2xl border border-[#E8DFD2] bg-[#FAF8F5] px-4 py-3.5 text-xs leading-5 text-[#625D55]">
                                Tidak perlu memasukkan rekening saat ini.
                                Informasi pencairan saldo diminta saat Anda
                                mengajukan penarikan hasil penjualan. Nusaluxe
                                mengelola komisi platform sesuai pengaturan
                                admin.
                            </div>

                            <button
                                type="submit"
                                disabled={processing || !data.city_id}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#141414] px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#9A7638] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                            >
                                {processing
                                    ? "Mengirim pengajuan..."
                                    : "Ajukan pembukaan butik"}
                                <ArrowUpRight className="h-4 w-4 text-[#D8B66F]" />
                            </button>
                        </form>
                    </section>
                </div>
            </main>
        </>
    );
}
