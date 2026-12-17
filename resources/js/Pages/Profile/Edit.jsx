import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head, Link } from "@inertiajs/react";
import { ArrowLeft } from "lucide-react";
import DeleteUserForm from "./Partials/DeleteUserForm";
import UpdatePasswordForm from "./Partials/UpdatePasswordForm";
import UpdateProfileInformationForm from "./Partials/UpdateProfileInformationForm";

export default function Edit({ mustVerifyEmail, status }) {
    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between gap-4">
                    <h2 className="text-xl font-semibold leading-tight text-[#141414]">
                        Pengaturan Akun
                    </h2>
                    <Link
                        href={route("akun.index")}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E2DBD0] bg-white px-4 py-2 text-xs font-semibold text-[#141414] hover:border-[#B89352]"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Kembali ke Akun Saya</span>
                    </Link>
                </div>
            }
        >
            <Head title="Pengaturan Profil — Nusaluxe" />

            <div className="min-h-screen w-full bg-[#FAF8F5] py-10">
                <div className="mx-auto w-full max-w-[1440px] space-y-6 px-5 sm:px-10 xl:px-14">
                    <div className="rounded-3xl border border-[#E6E0D6] bg-white p-6 shadow-2xs sm:p-8">
                        <UpdateProfileInformationForm
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                            className="max-w-2xl"
                        />
                    </div>

                    <div className="rounded-3xl border border-[#E6E0D6] bg-white p-6 shadow-2xs sm:p-8">
                        <UpdatePasswordForm className="max-w-2xl" />
                    </div>

                    <div className="rounded-3xl border border-[#E6E0D6] bg-white p-6 shadow-2xs sm:p-8">
                        <DeleteUserForm className="max-w-2xl" />
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
