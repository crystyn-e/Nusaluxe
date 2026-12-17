import React, { useEffect, useState } from "react";
import { Head, Link, useForm, usePage } from "@inertiajs/react";
import { ArrowLeft, Check, MapPin, Store } from "lucide-react";

const fieldClassName =
    "w-full rounded-xl border border-[#E5E5E5] bg-white px-4 py-3 text-sm text-[#171717] placeholder-[#8A8A8A] focus:border-black focus:outline-none focus:ring-2 focus:ring-black/10";

const EMSIFA_BASE = "https://www.emsifa.com/api-wilayah-indonesia/api";

export default function ShopProfile({ shop }) {
    const { flash } = usePage().props;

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
    const [regionError, setRegionError] = useState("");

    const { data, setData, patch, processing, errors } = useForm({
        city_id: shop.city_id ?? "",
        city_name: shop.city_name ?? "",
    });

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

    useEffect(() => {
        if (!selectedRegencyId && !selectedDistrictId && !selectedVillageId) {
            return;
        }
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

        setData({
            city_id: activeId,
            city_name: formattedLocation,
        });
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
        patch(route("seller.shops.profile.update"));
    }

    return (
        <>
            <Head title="Profil Toko — Nusaluxe" />
            <main className="min-h-screen bg-white px-4 py-8 text-[#171717] sm:px-6 sm:py-12">
                <div className="mx-auto max-w-2xl">
                    <Link
                        href={route("seller.center")}
                        className="inline-flex items-center gap-2 text-sm text-[#626262] hover:text-black"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Kembali ke Seller Centre
                    </Link>

                    <section className="mt-6 rounded-2xl border border-[#E8E8E8] bg-white p-5 sm:p-8">
                        <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F5F5F5]">
                                <Store className="h-5 w-5" />
                            </span>
                            <div>
                                <h1 className="text-xl font-semibold">
                                    Profil pengiriman toko
                                </h1>
                                <p className="mt-1 text-sm text-[#666]">
                                    {shop.name}
                                </p>
                            </div>
                        </div>

                        {flash?.success && (
                            <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                                <Check className="h-4 w-4 shrink-0" />
                                {flash.success}
                            </div>
                        )}

                        <div className="mt-6 rounded-xl border border-[#EFEFEF] bg-[#FAFAFA] p-4 text-xs text-[#555]">
                            <span className="font-semibold text-[#171717]">
                                Lokasi asal pengiriman saat ini:
                            </span>{" "}
                            {shop.city_name || "Belum diatur"}
                        </div>

                        <form onSubmit={submit} className="mt-6 space-y-5">
                            <div className="flex items-center gap-2 text-sm font-medium text-[#171717]">
                                <MapPin className="h-4 w-4 text-[#666]" />
                                Ubah Alamat Asal Pengiriman
                            </div>

                            {regionError && (
                                <p className="text-xs text-rose-700">
                                    {regionError}
                                </p>
                            )}

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="profile-province"
                                        className="mb-1.5 block text-xs font-medium text-[#555]"
                                    >
                                        Provinsi *
                                    </label>
                                    <select
                                        id="profile-province"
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
                                        htmlFor="profile-regency"
                                        className="mb-1.5 block text-xs font-medium text-[#555]"
                                    >
                                        Kabupaten / Kota *
                                    </label>
                                    <select
                                        id="profile-regency"
                                        value={selectedRegencyId}
                                        onChange={handleRegencyChange}
                                        disabled={!selectedProvinceId}
                                        className={`${fieldClassName} disabled:bg-[#F5F5F5] disabled:opacity-70`}
                                        required
                                    >
                                        <option value="">
                                            -- Pilih Kabupaten / Kota --
                                        </option>
                                        {regencies.map((reg) => (
                                            <option key={reg.id} value={reg.id}>
                                                {reg.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label
                                        htmlFor="profile-district"
                                        className="mb-1.5 block text-xs font-medium text-[#555]"
                                    >
                                        Kecamatan *
                                    </label>
                                    <select
                                        id="profile-district"
                                        value={selectedDistrictId}
                                        onChange={handleDistrictChange}
                                        disabled={!selectedRegencyId}
                                        className={`${fieldClassName} disabled:bg-[#F5F5F5] disabled:opacity-70`}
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
                                        htmlFor="profile-village"
                                        className="mb-1.5 block text-xs font-medium text-[#555]"
                                    >
                                        Kelurahan / Desa *
                                    </label>
                                    <select
                                        id="profile-village"
                                        value={selectedVillageId}
                                        onChange={handleVillageChange}
                                        disabled={!selectedDistrictId}
                                        className={`${fieldClassName} disabled:bg-[#F5F5F5] disabled:opacity-70`}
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
                                        htmlFor="profile-postal"
                                        className="mb-1.5 block text-xs font-medium text-[#555]"
                                    >
                                        Kode Pos *
                                    </label>
                                    <input
                                        id="profile-postal"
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
                            </div>

                            {errors.city_id && (
                                <p className="text-xs text-rose-700">
                                    {errors.city_id}
                                </p>
                            )}
                            {data.city_id && selectedRegencyId && (
                                <p className="text-xs text-emerald-700">
                                    Lokasi baru terpilih: {data.city_name}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={processing || !selectedRegencyId}
                                className="rounded-full bg-black px-5 py-3 text-sm font-semibold text-white hover:bg-[#333] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {processing
                                    ? "Menyimpan..."
                                    : "Simpan lokasi toko"}
                            </button>
                        </form>
                    </section>
                </div>
            </main>
        </>
    );
}
