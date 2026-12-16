import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function ForgotPassword({ status }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('password.email'));
    };

    return (
        <GuestLayout>
            <Head title="Lupa Kata Sandi - Lalampah" />

            <div className="mb-6">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                    Reset Kata Sandi
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                    Masukkan email terdaftar Anda. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi Anda.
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
                        placeholder="contoh: user@gmail.com"
                        className="mt-1.5 block w-full text-sm"
                        isFocused={true}
                        onChange={(e) => setData('email', e.target.value)}
                    />

                    <InputError message={errors.email} className="mt-1.5" />
                </div>

                <div className="pt-2">
                    <PrimaryButton className="w-full justify-center py-3 text-sm font-bold tracking-wide" disabled={processing}>
                        {processing ? 'Mengirim...' : 'Kirim Tautan Reset Sandi →'}
                    </PrimaryButton>
                </div>
            </form>

            <div className="mt-6 text-center border-t border-slate-100 pt-5">
                <Link
                    href={route('login')}
                    className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 underline"
                >
                    ← Kembali ke halaman masuk
                </Link>
            </div>
        </GuestLayout>
    );
}
