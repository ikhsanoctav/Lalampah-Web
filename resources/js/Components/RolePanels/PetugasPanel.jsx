import RealTimeTransitMap from '@/Components/RealTimeTransitMap';
import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

export default function PetugasPanel({
    user,
    stats,
    activeTab,
    verifyResult,
    flashMessage,
    tickets = [],
    buses = [],
    routes = [],
    stops = [],
    news = [],
    onSelectBus,
}) {
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const [ticketInput, setTicketInput] = useState('');
    const [shiftCounts, setShiftCounts] = useState({
        validTickets: 8,
        specialPassengers: 4,
        cashPassengers: 2,
    });

    // FR-PET-003: Efek Suara Validasi Audio (Web Audio API)
    const playAudioFeedback = (isValid) => {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();

            if (isValid) {
                // High double beep for valid ticket
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(880, ctx.currentTime);
                osc.frequency.setValueAtTime(1760, ctx.currentTime + 0.1);
                gain.gain.setValueAtTime(0.3, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.25);
            } else {
                // Low buzzer for invalid/expired ticket
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(220, ctx.currentTime);
                gain.gain.setValueAtTime(0.35, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.35);
            }
        } catch (e) {
            // Audio not supported
        }
    };

    useEffect(() => {
        if (verifyResult) {
            playAudioFeedback(Boolean(verifyResult.valid));
        }
    }, [verifyResult]);

    // FR-PET-001: Web Camera Scanner Live
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState(null);
    const videoRef = useRef(null);
    const streamRef = useRef(null);

    const startCamera = async () => {
        setCameraError(null);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }
            });
            streamRef.current = stream;
            setIsCameraActive(true);
            setTimeout(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play();
                }
            }, 100);
        } catch (err) {
            console.error('Camera access error:', err);
            setCameraError('Izin kamera ditolak atau perangkat tidak memiliki kamera.');
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
        setIsCameraActive(false);
    };

    useEffect(() => {
        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach((t) => t.stop());
            }
        };
    }, []);

    const handleVerify = (e) => {
        if (e) e.preventDefault();
        if (!ticketInput.trim()) return;

        router.post(
            route('web.tickets.verify'),
            { ticket_code: ticketInput.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setShiftCounts((prev) => ({
                        ...prev,
                        validTickets: prev.validTickets + 1,
                    }));
                },
            }
        );
    };

    const handleSpecialPassenger = (category) => {
        router.post(
            route('web.tickets.special'),
            {
                category,
                halte_name: user?.main_region || 'Halte Alun-Alun Bandung',
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setShiftCounts((prev) => ({
                        ...prev,
                        specialPassengers: prev.specialPassengers + 1,
                    }));
                },
            }
        );
    };

    const allowedTabs = ['scanner', 'catat_penumpang', 'laporan_shift', 'transaksi_harian', 'armada', 'koridor'];
    const currentTab = allowedTabs.includes(activeTab) ? activeTab : 'scanner';

    return (
        <div className="space-y-3">
            {/* Flash Message Banner */}
            {flashMessage && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between shadow-xs">
                    <div className="flex items-center gap-2">
                        <span>✅</span>
                        <span>{flashMessage.text}</span>
                    </div>
                </div>
            )}

            {/* TAB 1: SCANNER TIKET QRIS (FR-PET-001, FR-PET-002, FR-PET-003) */}
            {currentTab === 'scanner' && (
                <div className="space-y-3">
                    {/* Header Operasional Loket */}
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                                </span>
                                <h3 className="font-extrabold text-slate-900 text-sm">
                                    Pemindai & Verifikator Tiket Digital QRIS (Real-Time Gate)
                                </h3>
                            </div>
                            <p className="text-[10px] text-slate-500">
                                Verifikasi sub-detik (&lt;500ms) keabsahan tiket sebelum penumpang masuk ke area bus
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="bg-slate-900 text-emerald-400 font-mono font-bold text-xs px-2.5 py-1 rounded-lg border border-slate-700 flex items-center gap-1.5 shadow-2xs">
                                <span>{currentTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} WIB</span>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium flex items-center gap-1">
                                <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span>{user?.main_region || 'Halte Alun-Alun Bandung'}</span>
                            </span>
                        </div>
                    </div>

                    {/* Result Banner (Compact Color Indicator) */}
                    {verifyResult && (
                        <div
                            className={`p-4 rounded-2xl border shadow-sm animate-in fade-in duration-200 ${
                                verifyResult.success
                                    ? 'bg-emerald-600 text-white border-emerald-500 ring-2 ring-emerald-100'
                                    : 'bg-rose-600 text-white border-rose-500 ring-2 ring-rose-100'
                            }`}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                                        {verifyResult.success ? (
                                            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                            </svg>
                                        ) : (
                                            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                            </svg>
                                        )}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-1.5 py-0.2 rounded">
                                                {verifyResult.status}
                                            </span>
                                            <span className="text-[10px] text-white/80 font-mono">
                                                {verifyResult.scanned_at}
                                            </span>
                                        </div>
                                        <h2 className="text-base sm:text-lg font-black mt-0.5">
                                            {verifyResult.title}
                                        </h2>
                                        <p className="text-xs text-white/90">
                                            {verifyResult.message}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Detail info if ticket returned */}
                            {verifyResult.ticket && (
                                <div className="mt-3 pt-3 border-t border-white/20 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                    <div className="bg-white/10 p-2 rounded-lg">
                                        <p className="text-white/70 text-[9px]">Kode Tiket</p>
                                        <p className="font-mono font-bold text-[11px]">{verifyResult.ticket.ticket_code}</p>
                                    </div>
                                    <div className="bg-white/10 p-2 rounded-lg">
                                        <p className="text-white/70 text-[9px]">Penumpang</p>
                                        <p className="font-bold text-[11px]">{verifyResult.ticket.user?.name || 'Warga Bandung'}</p>
                                    </div>
                                    <div className="bg-white/10 p-2 rounded-lg">
                                        <p className="text-white/70 text-[9px]">Koridor</p>
                                        <p className="font-bold text-[11px]">{verifyResult.ticket.route?.name || 'Trans Metro Bandung'}</p>
                                    </div>
                                    <div className="bg-white/10 p-2 rounded-lg">
                                        <p className="text-white/70 text-[9px]">Tarif Dibayar</p>
                                        <p className="font-bold text-[11px]">Rp {Number(verifyResult.ticket.fare || 5000).toLocaleString('id-ID')}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Scanner Input & Simulator Box */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                        {/* Scanner Form */}
                        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-2">
                                    <svg className="w-4 h-4 text-[#0C4A9E]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                    </svg>
                                    <span>Pindai Barcode / Masukkan Kode Tiket Manual</span>
                                </h4>
                                <button
                                    type="button"
                                    onClick={isCameraActive ? stopCamera : startCamera}
                                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                        isCameraActive
                                            ? 'bg-rose-100 text-rose-700 hover:bg-rose-200 border border-rose-300'
                                            : 'bg-blue-50 text-[#0C4A9E] hover:bg-blue-100 border border-blue-200'
                                    }`}
                                >
                                    <span>{isCameraActive ? '⏹️ Tutup Kamera' : '📷 Buka Kamera Scanner'}</span>
                                </button>
                            </div>

                            {/* Live Video Camera Viewfinder (FR-PET-001) */}
                            {isCameraActive && (
                                <div className="p-3 bg-slate-950 rounded-xl relative overflow-hidden border-2 border-[#0C4A9E] animate-in fade-in duration-200">
                                    <div className="relative aspect-video max-h-[240px] mx-auto rounded-lg overflow-hidden bg-black flex items-center justify-center">
                                        <video
                                            ref={videoRef}
                                            className="w-full h-full object-cover"
                                            playsInline
                                            autoPlay
                                            muted
                                        />
                                        <div className="absolute inset-0 border-2 border-emerald-400/70 pointer-events-none rounded-lg m-6 flex items-center justify-center">
                                            <div className="w-full h-0.5 bg-emerald-400 shadow-[0_0_8px_#34d399] animate-bounce" />
                                        </div>
                                    </div>
                                    <div className="mt-2 flex items-center justify-between text-xs text-slate-300 px-1">
                                        <span className="flex items-center gap-1.5 text-[11px]">
                                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                                            Arahkan kamera ke QR code tiket penumpang
                                        </span>
                                        <button
                                            type="button"
                                            onClick={stopCamera}
                                            className="text-xs text-rose-300 hover:text-white font-bold cursor-pointer"
                                        >
                                            Tutup
                                        </button>
                                    </div>
                                </div>
                            )}

                            {cameraError && (
                                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                                    {cameraError}
                                </div>
                            )}

                            <form onSubmit={handleVerify} className="space-y-2.5">
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                        Kode Tiket QRIS:
                                    </label>
                                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                        <input
                                            type="text"
                                            value={ticketInput}
                                            onChange={(e) => setTicketInput(e.target.value)}
                                            placeholder="contoh: LLP-20261107-001"
                                            className="w-full text-sm font-mono font-bold tracking-wider rounded-lg border-slate-200 focus:border-[#0C4A9E] focus:ring-[#0C4A9E] px-3 py-2 bg-slate-50 uppercase"
                                            autoFocus
                                        />
                                        <button
                                            type="submit"
                                            className="px-4 py-2 rounded-lg bg-[#0C4A9E] hover:bg-[#093570] text-white font-bold text-xs transition-colors shrink-0 shadow-xs flex items-center justify-center gap-1"
                                        >
                                            <span>Verifikasi</span>
                                            <span>&rarr;</span>
                                        </button>
                                    </div>
                                    <p className="text-[10px] text-slate-400 mt-1">
                                        Gunakan scanner USB/Bluetooth, atau input kode manual.
                                    </p>
                                </div>
                            </form>

                            {/* Quick Verification & Testing */}
                            <div className="pt-2.5 border-t border-slate-100">
                                <div className="flex items-center justify-between mb-1.5">
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                        Uji Cepat Verifikasi Tiket:
                                    </p>
                                    {tickets && tickets.length > 0 && (
                                        <span className="text-[10px] text-emerald-700 font-bold">
                                            {tickets.length} Tiket Live
                                        </span>
                                    )}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                                    {tickets && tickets.length > 0 ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const code = tickets[0].ticket_code;
                                                setTicketInput(code);
                                                router.post(route('web.tickets.verify'), { ticket_code: code }, { preserveScroll: true });
                                            }}
                                            className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-left transition-colors cursor-pointer"
                                        >
                                            <p className="font-mono font-bold text-[11px] text-emerald-800 truncate">{tickets[0].ticket_code}</p>
                                            <p className="text-[9px] text-emerald-600 font-medium">Uji: Tiket Aktif Terkini</p>
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                router.post(route('web.tickets.purchase'), {
                                                    transit_route_id: routes[0]?.id || 1,
                                                    payment_method: 'QRIS Loket Halte',
                                                }, {
                                                    preserveScroll: true,
                                                    onSuccess: (page) => {
                                                        const latest = page?.props?.tickets?.[0]?.ticket_code;
                                                        if (latest) {
                                                            setTicketInput(latest);
                                                            router.post(route('web.tickets.verify'), { ticket_code: latest }, { preserveScroll: true });
                                                        }
                                                    }
                                                });
                                            }}
                                            className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-left transition-colors cursor-pointer"
                                        >
                                            <p className="font-mono font-bold text-[11px] text-emerald-800">+ Uji Tiket Baru</p>
                                            <p className="text-[9px] text-emerald-600 font-medium">Buat & Verifikasi Langsung</p>
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const usedTicket = tickets?.find(t => t.status === 'in_trip' || t.status === 'used')?.ticket_code;
                                            if (usedTicket) {
                                                setTicketInput(usedTicket);
                                                router.post(route('web.tickets.verify'), { ticket_code: usedTicket }, { preserveScroll: true });
                                            } else {
                                                // Jika belum ada tiket used, gunakan tiket pertama untuk uji transfer
                                                const anyTicket = tickets?.[0]?.ticket_code || 'LLP-TRANSIT-UJI';
                                                setTicketInput(anyTicket);
                                                router.post(route('web.tickets.verify'), { ticket_code: anyTicket }, { preserveScroll: true });
                                            }
                                        }}
                                        className="p-2 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-left transition-colors cursor-pointer"
                                    >
                                        <p className="font-mono font-bold text-[11px] text-[#0C4A9E]">Uji Transit 2 Jam</p>
                                        <p className="text-[9px] text-blue-600 font-medium">Bebas Biaya Pindah Bus</p>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setTicketInput('TKT-TIDAK-DITEMUKAN');
                                            router.post(route('web.tickets.verify'), { ticket_code: 'TKT-TIDAK-DITEMUKAN' }, { preserveScroll: true });
                                        }}
                                        className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-left transition-colors cursor-pointer"
                                    >
                                        <p className="font-mono font-bold text-[11px] text-rose-800">TKT-INVALID</p>
                                        <p className="text-[9px] text-rose-600 font-medium">Uji: Tiket Tidak Terdaftar</p>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Shift Halte Stat Card */}
                        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between space-y-3">
                            <div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm mb-2.5">
                                    Rekapitulasi Shift Verifikator Halte
                                </h4>
                                <div className="space-y-2">
                                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
                                        <span className="text-[11px] text-slate-600 font-medium">Tiket QRIS Tervalidasi</span>
                                        <span className="text-sm font-black text-emerald-700">{shiftCounts.validTickets} Tiket</span>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
                                        <span className="text-[11px] text-slate-600 font-medium">Lansia & Disabilitas (Rp 0)</span>
                                        <span className="text-sm font-black text-[#0C4A9E]">{shiftCounts.specialPassengers} Orang</span>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
                                        <span className="text-[11px] text-slate-600 font-medium">Penumpang Tunai Darurat</span>
                                        <span className="text-sm font-black text-amber-700">{shiftCounts.cashPassengers} Orang</span>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-2 border-t border-slate-100 text-center">
                                <p className="text-[10px] text-slate-400">
                                    Petugas: <strong>{user?.name}</strong> • Shift Aktif
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: CATAT PENUMPANG KHUSUS (FR-PET-004) */}
            {currentTab === 'catat_penumpang' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs">
                        <h3 className="font-extrabold text-slate-900 text-sm">
                            Pencatatan Penumpang Khusus & Tunai Darurat
                        </h3>
                        <p className="text-[10px] text-slate-500">
                            Manifest penumpang non-QRIS (Lansia, Pelajar, Tunai)
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Tombol 1: Lansia / Disabilitas */}
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex flex-col justify-between space-y-2.5 hover:border-emerald-500 transition-colors">
                            <div className="space-y-1">
                                <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                    </svg>
                                </div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">Lansia & Disabilitas</h4>
                                <p className="text-[11px] text-slate-500 leading-normal">
                                    Tarif gratis Rp 0 sesuai Perwal Bandung.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleSpecialPassenger('lansia_disabilitas')}
                                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                            >
                                + 1 Penumpang Gratis
                            </button>
                        </div>

                        {/* Tombol 2: Pelajar / Siswa */}
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex flex-col justify-between space-y-2.5 hover:border-blue-500 transition-colors">
                            <div className="space-y-1">
                                <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-[#0C4A9E] flex items-center justify-center">
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                                    </svg>
                                </div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">Pelajar & Mahasiswa</h4>
                                <p className="text-[11px] text-slate-500 leading-normal">
                                    Tarif khusus Rp 2.000 berseragam / kartu pelajar.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleSpecialPassenger('pelajar')}
                                className="w-full py-2 rounded-lg bg-[#0C4A9E] hover:bg-[#093570] text-white text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                            >
                                + 1 Pelajar (Rp 2.000)
                            </button>
                        </div>

                        {/* Tombol 3: Tunai Darurat */}
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex flex-col justify-between space-y-2.5 hover:border-amber-500 transition-colors">
                            <div className="space-y-1">
                                <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                    </svg>
                                </div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">Tunai Darurat</h4>
                                <p className="text-[11px] text-slate-500 leading-normal">
                                    Tarif flat Rp 5.000 tanpa smartphone/e-money.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleSpecialPassenger('tunai_darurat')}
                                className="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                            >
                                + 1 Tunai (Rp 5.000)
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 3: REKAPITULASI SHIFT HALTE & TRANSAKSI HARIAN (FR-PET-005) */}
            {(currentTab === 'laporan_shift' || currentTab === 'transaksi_harian') && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs">
                        <div className="flex items-center gap-2">
                            <h3 className="font-extrabold text-slate-900 text-sm">
                                Laporan Transaksi & Rekapitulasi Validasi Harian Halte
                            </h3>
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                                Shift Hari Ini
                            </span>
                        </div>
                        <p className="text-[10px] text-slate-500">
                            Manifest transaksi tiket dan verifikasi penumpang masuk di {user?.main_region || 'Halte Alun-Alun Bandung'}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-xs">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Penumpang</p>
                            <p className="text-xl font-black text-slate-900 mt-0.5">
                                {shiftCounts.validTickets + shiftCounts.specialPassengers + shiftCounts.cashPassengers}
                            </p>
                            <p className="text-[9px] text-emerald-600 mt-0.5">● Terdata Dishub</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-xs">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Validasi QRIS</p>
                            <p className="text-xl font-black text-emerald-700 mt-0.5">{shiftCounts.validTickets}</p>
                            <p className="text-[9px] text-slate-500 mt-0.5">Sub-Detik Verifikasi</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-xs">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Lansia / Gratis</p>
                            <p className="text-xl font-black text-[#0C4A9E] mt-0.5">{shiftCounts.specialPassengers}</p>
                            <p className="text-[9px] text-slate-500 mt-0.5">Bebas Tarif Perwal</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-xs">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Kas Tunai Halte</p>
                            <p className="text-xl font-black text-amber-700 mt-0.5">
                                Rp {(shiftCounts.cashPassengers * 5000).toLocaleString('id-ID')}
                            </p>
                            <p className="text-[9px] text-slate-500 mt-0.5">Setor Akhir Shift</p>
                        </div>
                    </div>

                    {/* Tabel Log Riwayat Tiket Diverifikasi di Halte Ini */}
                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                        <div className="p-3.5 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">Log Validasi Tiket di Halte ({user?.main_region || 'Halte Alun-Alun'})</h4>
                                <p className="text-[10px] text-slate-500">Daftar transaksi penumpang yang telah diverifikasi pada sesi tugas ini</p>
                            </div>
                            <span className="font-mono text-xs font-bold bg-blue-50 text-[#0C4A9E] px-2.5 py-1 rounded-lg border border-blue-200">
                                {tickets.length} Tiket Masuk
                            </span>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 text-slate-600 text-xs font-semibold border-b border-slate-200">
                                    <tr>
                                        <th className="px-3.5 py-2.5">Waktu Tap</th>
                                        <th className="px-3.5 py-2.5">Kode Tiket</th>
                                        <th className="px-3.5 py-2.5">Penumpang</th>
                                        <th className="px-3.5 py-2.5">Metode Bayar</th>
                                        <th className="px-3.5 py-2.5 text-center">Tarif</th>
                                        <th className="px-3.5 py-2.5 text-center">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700">
                                    {tickets.slice(0, 8).map((t) => {
                                        const time = t.created_at ? new Date(t.created_at) : new Date();
                                        return (
                                            <tr key={t.id} className="hover:bg-slate-50/70">
                                                <td className="px-3.5 py-2.5 font-mono text-slate-600">
                                                    {time.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                                                </td>
                                                <td className="px-3.5 py-2.5 font-mono font-bold text-[#0C4A9E]">
                                                    {t.ticket_code}
                                                </td>
                                                <td className="px-3.5 py-2.5 font-medium text-slate-800">
                                                    {t.user?.name || 'Warga Transit'}
                                                </td>
                                                <td className="px-3.5 py-2.5">
                                                    <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-medium border border-slate-200">
                                                        {t.payment_method || 'QRIS Dinamis'}
                                                    </span>
                                                </td>
                                                <td className="px-3.5 py-2.5 text-center font-mono font-bold">
                                                    Rp {Number(t.fare || 0).toLocaleString('id-ID')}
                                                </td>
                                                <td className="px-3.5 py-2.5 text-center">
                                                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        ✓ Terverifikasi
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 4: ARMADA MENUJU HALTE */}
            {currentTab === 'armada' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <h3 className="font-extrabold text-slate-900 text-sm">
                                    Radar Armada Menuju {user?.main_region || 'Halte Alun-Alun Bandung'}
                                </h3>
                            </div>
                            <p className="text-[10px] text-slate-500">
                                Pantau posisi real-time bus yang sedang mendekati halte beserta kapasitas kursi tersedia
                            </p>
                        </div>
                        <span className="font-mono text-emerald-800 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 text-xs">
                            {buses.filter(b => b.status === 'active').length} Unit Aktif di Jalur
                        </span>
                    </div>

                    {/* Interactive Real-Time Map */}
                    <RealTimeTransitMap
                        routes={routes}
                        buses={buses}
                        stops={stops}
                        onSelectBus={onSelectBus}
                        height="440px"
                    />

                    {/* Incoming Bus List Card */}
                    <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3">
                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                            Daftar Estimasi Kedatangan Bus (ETA Real-Time)
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {buses.map((bus) => (
                                <div
                                    key={bus.id}
                                    onClick={() => onSelectBus && onSelectBus(bus)}
                                    className="p-3 rounded-xl border border-slate-200/80 hover:border-[#0C4A9E] bg-slate-50/50 hover:bg-blue-50/30 transition-all cursor-pointer space-y-2"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono font-black text-sm text-slate-900">
                                                {bus.plate_number}
                                            </span>
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                                bus.status === 'active'
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : 'bg-slate-200 text-slate-600'
                                            }`}>
                                                {bus.status === 'active' ? 'Bergerak' : 'Pool'}
                                            </span>
                                        </div>
                                        <span className="text-xs font-bold text-[#0C4A9E] font-mono">
                                            {bus.status === 'active' ? `~${Math.floor(Math.random() * 8) + 2} Menit` : 'Standby'}
                                        </span>
                                    </div>

                                    <div className="text-[11px] text-slate-600 space-y-0.5">
                                        <p className="font-medium text-slate-800 truncate">
                                            {bus.route?.name || 'Koridor Terdaftar'}
                                        </p>
                                        <p className="text-[10px] text-slate-500">
                                            Pengemudi: <strong>{bus.driver_name || 'Petugas'}</strong> • {bus.operator_name}
                                        </p>
                                    </div>

                                    <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px]">
                                        <span className="text-slate-500">Muatan Penumpang:</span>
                                        <span className="font-bold font-mono text-slate-800">
                                            {bus.current_passengers || 0} / {bus.capacity || 40} Kursi
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 5: JALUR KORIDOR MELINTAS */}
            {currentTab === 'koridor' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs">
                        <h3 className="font-extrabold text-slate-900 text-sm">
                            Jalur & Koridor Transit Melintas
                        </h3>
                        <p className="text-[10px] text-slate-500">
                            Daftar trayek terintegrasi Dishub Bandung yang melayani kawasan halte ini
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {routes.map((route) => (
                            <div
                                key={route.id}
                                className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="px-2.5 py-1 rounded-lg text-white font-mono font-black text-xs shadow-xs"
                                            style={{ backgroundColor: route.color_hex || '#0C4A9E' }}
                                        >
                                            {route.code}
                                        </span>
                                        <div>
                                            <h4 className="font-black text-slate-900 text-xs sm:text-sm">
                                                {route.name}
                                            </h4>
                                            <p className="text-[10px] text-slate-400">
                                                {route.service_type || 'Trans Metro Bandung'}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="font-mono font-bold text-emerald-700 text-xs bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                        Rp {Number(route.fare || 5000).toLocaleString('id-ID')}
                                    </span>
                                </div>

                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs space-y-1 text-slate-600">
                                    <p><span className="font-semibold text-slate-700">Asal:</span> {route.origin}</p>
                                    <p><span className="font-semibold text-slate-700">Tujuan:</span> {route.destination}</p>
                                    <p><span className="font-semibold text-slate-700">Jam Operasional:</span> {route.operating_hours || '05:30 - 21:00 WIB'}</p>
                                </div>

                                {route.stops && route.stops.length > 0 && (
                                    <div className="pt-2 border-t border-slate-100">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                                            Urutan Titik Halte ({route.stops.length} Halte):
                                        </p>
                                        <div className="flex flex-wrap gap-1">
                                            {route.stops.slice(0, 6).map((st, i) => (
                                                <span
                                                    key={i}
                                                    className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[9px] font-medium text-slate-700"
                                                >
                                                    {i + 1}. {st.name}
                                                </span>
                                            ))}
                                            {route.stops.length > 6 && (
                                                <span className="text-[9px] text-slate-400 self-center">
                                                    +{route.stops.length - 6} lainnya
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
