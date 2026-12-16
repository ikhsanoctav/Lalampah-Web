import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link } from '@inertiajs/react';

export default function GuestLayout({ children }) {
    return (
        <div className="relative min-h-screen flex flex-col justify-center items-center bg-slate-50 text-slate-800 selection:bg-[#0C4A9E] selection:text-white px-4 py-12 sm:px-6">
            {/* Soft Ambient Background Glow (Bright) */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-80 bg-gradient-to-b from-blue-100/50 via-emerald-50/30 to-transparent blur-3xl pointer-events-none" />

            {/* Subtle Grid Pattern */}
            <div
                className="absolute inset-0 opacity-30 pointer-events-none"
                style={{
                    backgroundImage: `radial-gradient(circle at 1px 1px, #CBD5E1 1px, transparent 0)`,
                    backgroundSize: '32px 32px',
                }}
            />

            <div className="relative z-10 w-full max-w-md">
                {/* Brand Logo Header */}
                <div className="text-center mb-8">
                    <Link href="/" className="inline-flex flex-col items-center group">
                        <ApplicationLogo className="h-16 w-16 drop-shadow-sm transition-transform group-hover:scale-105 duration-200" />
                        <div className="mt-3.5 flex items-center gap-2">
                            <span className="text-2xl font-black tracking-tight text-slate-900 font-sans">
                                LALAMPAH
                            </span>
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-[#0C4A9E] border border-blue-200">
                                BANDUNG
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 font-medium">
                            Layanan Lacak Mobilitas Pangangkutan Harian
                        </p>
                    </Link>
                </div>

                {/* Content Card (Bright Pure White) */}
                <div className="w-full bg-white rounded-3xl border border-slate-200/90 shadow-xl shadow-slate-200/50 p-6 sm:p-8">
                    {children}
                </div>

                {/* Footer Notice */}
                <div className="mt-8 text-center text-xs text-slate-400">
                    <p>© 2026 Lalampah Transit System • Kota Bandung</p>
                    <p className="mt-1 text-slate-500">Dinas Perhubungan & DAMRI Cabang Bandung</p>
                </div>
            </div>
        </div>
    );
}
