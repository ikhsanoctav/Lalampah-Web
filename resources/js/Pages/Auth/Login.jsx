import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function Login({ status, canResetPassword }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    const fillAccount = (email) => {
        setData((prev) => ({
            ...prev,
            email: email,
            password: 'Lalampah123!',
        }));
    };

    return (
        <GuestLayout>
            <Head title="Masuk - Lalampah" />

            <div className="mb-6">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                    Masuk ke Sistem Lalampah
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                    Silakan masukkan email dan kata sandi untuk mengakses pusat kendali.
                </p>
            </div>

            {status && (
                <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm font-medium text-emerald-800">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <InputLabel htmlFor="email" value="Alamat Email" className="text-slate-700 font-medium text-xs uppercase tracking-wider" />

                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        placeholder="contoh: admin@lalampah.bandung.go.id"
                        className="mt-1.5 block w-full text-sm"
                        autoComplete="username"
                        isFocused={true}
                        onChange={(e) => setData('email', e.target.value)}
                    />

                    <InputError message={errors.email} className="mt-1.5" />
                </div>

                <div>
                    <div className="flex items-center justify-between">
                        <InputLabel htmlFor="password" value="Kata Sandi" className="text-slate-700 font-medium text-xs uppercase tracking-wider" />
                        {canResetPassword && (
                            <Link
                                href={route('password.request')}
                                className="text-xs text-emerald-600 hover:text-emerald-700 font-medium transition-colors"
                            >
                                Lupa kata sandi?
                            </Link>
                        )}
                    </div>

                    <TextInput
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        placeholder="••••••••"
                        className="mt-1.5 block w-full text-sm"
                        autoComplete="current-password"
                        onChange={(e) => setData('password', e.target.value)}
                    />

                    <InputError message={errors.password} className="mt-1.5" />
                </div>

                <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center cursor-pointer select-none">
                        <Checkbox
                            name="remember"
                            checked={data.remember}
                            onChange={(e) =>
                                setData('remember', e.target.checked)
                            }
                        />
                        <span className="ms-2 text-xs text-slate-600 font-medium">
                            Ingat sesi saya
                        </span>
                    </label>
                </div>

                <div className="pt-2">
                    <PrimaryButton
                        className="w-full justify-center py-3 text-sm font-bold tracking-wide"
                        disabled={processing}
                    >
                        {processing ? 'Memproses...' : 'Masuk Sekarang →'}
                    </PrimaryButton>
                </div>
            </form>

            {/* Quick Fill Demo Roles (5 Roles PRD Enterprise) */}
            <div className="mt-6 pt-5 border-t border-slate-100">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Masuk Cepat Multi-Role (PRD Lalampah):
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                        type="button"
                        onClick={() => fillAccount('admin@lalampah.bandung.go.id')}
                        className="text-left p-2 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 transition-colors"
                    >
                        <p className="text-xs font-bold text-slate-800">Dishub Bandung</p>
                        <p className="text-[10px] text-slate-500">Superadmin</p>
                    </button>
                    <button
                        type="button"
                        onClick={() => fillAccount('operator@damri.co.id')}
                        className="text-left p-2 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 transition-colors"
                    >
                        <p className="text-xs font-bold text-slate-800">Operator DAMRI</p>
                        <p className="text-[10px] text-slate-500">Operator Armada</p>
                    </button>
                    <button
                        type="button"
                        onClick={() => fillAccount('petugas.alunalun@lalampah.id')}
                        className="text-left p-2 rounded-lg bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 transition-colors"
                    >
                        <p className="text-xs font-bold text-slate-800">Petugas Halte</p>
                        <p className="text-[10px] text-slate-500">Verifikator QR</p>
                    </button>
                    <button
                        type="button"
                        onClick={() => fillAccount('driver.hendra@lalampah.id')}
                        className="text-left p-2 rounded-lg bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 transition-colors"
                    >
                        <p className="text-xs font-bold text-slate-800">Supir / Driver</p>
                        <p className="text-[10px] text-slate-500">TMB Koridor 1</p>
                    </button>
                    <button
                        type="button"
                        onClick={() => fillAccount('ikhsanocta12@gmail.com')}
                        className="text-left p-2 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 transition-colors col-span-2 sm:col-span-1"
                    >
                        <p className="text-xs font-bold text-slate-800">Penumpang</p>
                        <p className="text-[10px] text-slate-500">Warga Komuter</p>
                    </button>
                </div>
            </div>

            <div className="mt-5 text-center">
                <p className="text-xs text-slate-500">
                    Belum punya akun?{' '}
                    <Link
                        href={route('register')}
                        className="font-semibold text-emerald-600 hover:text-emerald-700 underline"
                    >
                        Daftar akun baru
                    </Link>
                </p>
            </div>
        </GuestLayout>
    );
}
