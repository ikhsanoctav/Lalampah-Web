import RealTimeTransitMap from '@/Components/RealTimeTransitMap';
import ConfirmModal from '@/Components/ConfirmModal';
import { triggerToast } from '@/Components/ToastContainer';
import { getRouteEndpoints } from '@/Utils/busUtils';
import { router } from '@inertiajs/react';
import { useEffect, useState, useRef } from 'react';

// Chime Audio Tone via Web Audio API (Elegan & Ringan tanpa perlu file mp3)
const playPaymentChime = () => {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        // Nada 1 (E5: 659.25Hz)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(659.25, now);
        gain1.gain.setValueAtTime(0.18, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.35);

        // Nada 2 (A5: 880Hz) - Chime finish
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(880, now + 0.12);
        gain2.gain.setValueAtTime(0.22, now + 0.12);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.12);
        osc2.stop(now + 0.6);
    } catch (_) {
        // Abaikan jika browser belum mengizinkan autoplay audio
    }
};

export default function PengemudiPanel({
    user,
    stats,
    tickets = [],
    activeTab,
    driverBus,
    flashMessage,
    buses = [],
    routes = [],
    stops = [],
    news = [],
    onSelectBus,
}) {
    const [currentTime, setCurrentTime] = useState(new Date());
    const [isQrisModalOpen, setIsQrisModalOpen] = useState(false);
    const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
    const [selectedClaimBusId, setSelectedClaimBusId] = useState('');
    const [historyFilter, setHistoryFilter] = useState('TODAY'); // 'TODAY', 'ALL'

    const handlePrintBusQr = () => {
        if (!currentBus) return;
        const win = window.open('', '_blank', 'width=750,height=950');
        if (!win) return;
        const fareFormatted = 'Rp ' + Number(currentBus.route?.fare || 5000).toLocaleString('id-ID');
        const { origin, destination } = getRouteEndpoints(currentBus?.route);
        const routeStopsList = stops.filter(s => s.transit_route_id === currentBus.transit_route_id);
        const stopsSummary = routeStopsList.length > 0
            ? routeStopsList.map(s => s.name).join(' &bull; ')
            : 'Halte-Halte Resmi Koridor Terkoneksi';

        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=6&data=${encodeURIComponent(
            `LALAMPAH-BUS:${currentBus.id}:${currentBus.plate_number}:${currentBus.route?.code || 'TMB-01'}:${origin}:${destination}:${currentBus.route?.fare || 5000}`
        )}`;

        win.document.write(`
            <html>
                <head>
                    <title>Stiker Barcode Trayek - ${currentBus.plate_number} (${origin} - ${destination})</title>
                    <style>
                        body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 20px; text-align: center; background: #fff; }
                        .card { border: 4px solid #0f172a; border-radius: 20px; padding: 24px; max-width: 520px; margin: 0 auto; box-shadow: 0 4px 16px rgba(0,0,0,0.12); }
                        .badge { display: inline-block; background: #0c4a9e; color: #fff; font-weight: 900; font-size: 13px; padding: 6px 16px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 1px; }
                        .plate { font-size: 34px; font-weight: 900; font-family: monospace; color: #0f172a; margin: 10px 0 2px; }
                        .operator { font-size: 14px; font-weight: bold; color: #475569; }
                        .trayek-box { background: #eff6ff; border: 2px dashed #3b82f6; border-radius: 14px; padding: 12px; margin: 14px 0; }
                        .trayek-label { font-size: 11px; font-weight: 900; color: #1d4ed8; text-transform: uppercase; letter-spacing: 0.5px; }
                        .trayek-route { font-size: 20px; font-weight: 900; color: #0f172a; margin-top: 4px; }
                        .trayek-arrow { color: #2563eb; }
                        .stops-box { font-size: 11px; color: #64748b; margin-top: 6px; line-height: 1.4; }
                        .qr-box { border: 3px solid #0f172a; border-radius: 16px; padding: 14px; display: inline-block; background: #fff; margin: 8px 0; }
                        .qr-box img { width: 260px; height: 260px; display: block; }
                        .fare-box { background: #f0fdf4; border: 2px solid #bbf7d0; border-radius: 12px; padding: 10px; margin: 12px 0; }
                        .fare-label { font-size: 11px; font-weight: bold; color: #166534; text-transform: uppercase; }
                        .fare-value { font-size: 28px; font-weight: 900; color: #15803d; font-family: monospace; }
                        .footer { font-size: 11px; color: #64748b; line-height: 1.5; margin-top: 10px; }
                    </style>
                </head>
                <body>
                    <div class="card">
                        <div class="badge">1 UNIT BIS 1 BARCODE PEMBAYARAN TRAYEK</div>
                        <div class="plate">${currentBus.plate_number}</div>
                        <div class="operator">${currentBus.operator_name || 'Trans Metro Bandung'} &bull; ${currentBus.route?.code || 'TMB-01'}</div>

                        <div class="trayek-box">
                            <div class="trayek-label">Jurusan Resmi Trayek Ini:</div>
                            <div class="trayek-route">
                                ${origin} <span class="trayek-arrow">&rarr;</span> ${destination}
                            </div>
                            <div class="stops-box">
                                <strong>Melintasi Halte:</strong> ${stopsSummary}
                            </div>
                        </div>

                        <div class="qr-box">
                            <img src="${qrUrl}" alt="Barcode Pembayaran Trayek" />
                        </div>

                        <div class="fare-box">
                            <div class="fare-label">Tarif Flat Penumpang Jurusan Ini</div>
                            <div class="fare-value">${fareFormatted}</div>
                        </div>

                        <div class="footer">
                            <strong>Dinas Perhubungan Kota Bandung &bull; BLUD Angkutan Perkotaan</strong><br/>
                            Arahkan kamera aplikasi Lalampah ke barcode ini untuk membayar tiket langsung sesuai jurusan bus ini.
                        </div>
                    </div>
                    <script>
                        window.onload = function() {
                            setTimeout(function() { window.print(); }, 400);
                        }
                    </script>
                </body>
            </html>
        `);
        win.document.close();
    };

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const currentBus = driverBus || (buses.find((b) => (b.driver_id && user?.id && b.driver_id === user.id) || (user?.name && b.driver_name?.toLowerCase() === user.name.toLowerCase()))) || null;

    const isDutyActive = currentBus?.status === 'active';
    const busCapacity = currentBus?.capacity || 40;
    const busCurrentPassengers = currentBus?.current_passengers || 0;
    const occupancyPercent = currentBus ? Math.round((busCurrentPassengers / busCapacity) * 100) : 0;

    // Ref untuk melacak kenaikan penumpang secara real-time (cth: dari scan QRIS aplikasi mobile penumpang)
    const prevPassengerCountRef = useRef(currentBus?.current_passengers ?? null);

    useEffect(() => {
        if (!currentBus) return;
        const currentCount = currentBus.current_passengers || 0;

        // Jika jumlah penumpang bertambah dari luar (misal: penumpang scan QRIS lewat HP Android)
        if (prevPassengerCountRef.current !== null && currentCount > prevPassengerCountRef.current) {
            const added = currentCount - prevPassengerCountRef.current;
            playPaymentChime();

            triggerToast({
                type: 'success',
                title: '🔔 Pembayaran Masuk di Bus Anda!',
                message: `+${added} Penumpang berhasil membayar via QRIS/Aplikasi di armada ${currentBus.plate_number}. Muatan saat ini: ${currentCount}/${currentBus.capacity} kursi.`,
                duration: 6000,
            });

            // Kirim notifikasi ke topbar dropdown
            window.dispatchEvent(
                new CustomEvent('lalampah:notification', {
                    detail: {
                        roles: ['pengemudi'],
                        type: 'tap_in',
                        title: `Pembayaran Masuk (${currentBus.plate_number})`,
                        message: `+${added} Penumpang terbayar via QRIS/Barcode. Muatan terkini: ${currentCount} orang.`,
                    },
                })
            );
        }

        prevPassengerCountRef.current = currentCount;
    }, [currentBus?.current_passengers, currentBus?.plate_number]);

    const handleClaimBus = (e) => {
        if (e) e.preventDefault();
        const targetId = selectedClaimBusId || buses[0]?.id;
        if (!targetId) return;
        router.post(
            route('web.driver.claim_bus'),
            { bus_id: targetId },
            {
                preserveScroll: true,
                onSuccess: () => setIsClaimModalOpen(false),
            }
        );
    };

    const handleDutyToggle = () => {
        if (!currentBus) return;
        const willBeActive = !isDutyActive;
        triggerToast({
            type: willBeActive ? 'success' : 'info',
            title: willBeActive ? '🟢 Kendaraan Diaktifkan' : '⚪ Kendaraan Dinonaktifkan',
            message: willBeActive
                ? `Armada ${currentBus.plate_number} kini berstatus AKTIF (Beroperasi di rute). Sinyal telematika terhubung ke Dishub.`
                : `Armada ${currentBus.plate_number} kini berstatus NON-AKTIF (Istirahat / Pool).`,
            duration: 4500,
        });

        router.post(
            route('web.driver.duty'),
            {
                bus_id: currentBus.id,
                action: isDutyActive ? 'stop' : 'start',
            },
            { preserveScroll: true }
        );
    };

    const handlePassengerChange = (delta, paymentMethod = 'E-Money (Tap on Bus)') => {
        if (!currentBus) return;

        if (delta === 1) {
            playPaymentChime();
            triggerToast({
                type: 'success',
                title: '🔔 Pembayaran Diterima!',
                message: `+1 Penumpang via ${paymentMethod} dicatat ke armada ${currentBus.plate_number}.`,
                duration: 4500,
            });
        } else if (delta === -1) {
            triggerToast({
                type: 'info',
                title: 'Penumpang Turun',
                message: `-1 Penumpang turun di halte dari armada ${currentBus.plate_number}.`,
                duration: 3500,
            });
        }

        router.post(
            route('web.driver.passengers'),
            {
                bus_id: currentBus.id,
                delta,
                payment_method: paymentMethod,
            },
            { preserveScroll: true }
        );
    };

    const [confirmSosOpen, setConfirmSosOpen] = useState(false);

    const handleTriggerSos = () => {
        if (!currentBus) return;
        setConfirmSosOpen(true);
    };

    const executeTriggerSos = () => {
        if (!currentBus) return;
        setConfirmSosOpen(false);
        router.post(
            route('web.driver.sos'),
            {
                bus_id: currentBus.id,
                reason: 'Kondisi Darurat Lapangan / Gangguan Keamanan',
            },
            { preserveScroll: true }
        );
    };

    // Filter transactions on this bus
    const busTicketsAll = tickets.filter(
        (t) => currentBus && (t.bus_id === currentBus.id || (!t.bus_id && t.transit_route_id === currentBus.transit_route_id))
    );

    const todayBusTickets = busTicketsAll.filter((t) => {
        const tDate = t.created_at ? new Date(t.created_at) : new Date();
        return tDate.toDateString() === new Date().toDateString();
    });

    const displayBusTickets = historyFilter === 'TODAY' ? todayBusTickets : busTicketsAll;
    const todayBusRevenue = todayBusTickets.reduce((acc, t) => acc + Number(t.fare || 0), 0);
    const totalBusRevenue = busTicketsAll.reduce((acc, t) => acc + Number(t.fare || 0), 0);
    const busTransactions = busTicketsAll.slice(0, 5);

    const allowedTabs = ['driver_cockpit', 'riwayat_tarikan', 'transaksi_harian', 'qris_display', 'panic_sos', 'armada', 'cms_berita'];
    const currentTab = allowedTabs.includes(activeTab) ? activeTab : 'driver_cockpit';

    return (
        <div className="space-y-3">
            {/* Flash Message Banner */}
            {flashMessage && (
                <div
                    className={`p-3 rounded-lg text-xs font-medium flex items-center justify-between shadow-2xs ${flashMessage.type === 'danger'
                        ? 'bg-rose-600 text-white'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                >
                    <div className="flex items-center gap-2">
                        {flashMessage.type === 'danger' ? (
                            <svg className="w-4 h-4 text-white shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        ) : (
                            <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        )}
                        <span>{flashMessage.text}</span>
                    </div>
                </div>
            )}

            {/* TAB: DRIVER COCKPIT (FR-DRV-001, FR-DRV-002, FR-DRV-003) */}
            {currentTab === 'driver_cockpit' && (
                <div className="space-y-3">
                    {!currentBus ? (
                        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-3">
                            <span className="text-3xl">🚌</span>
                            <h3 className="text-base font-bold text-amber-900">Belum Ada Armada Bus Ditugaskan</h3>
                            <p className="text-xs text-amber-700 max-w-md mx-auto">
                                Halo <strong>{user?.name}</strong>, akun Anda saat ini belum terhubung ke unit bus operasional hari ini. Silakan pilih armada bus dinas Anda dari daftar armada di bawah ini untuk memulai bertugas:
                            </p>
                            <div className="max-w-md mx-auto flex flex-col sm:flex-row gap-2 pt-2">
                                <select
                                    value={selectedClaimBusId}
                                    onChange={(e) => setSelectedClaimBusId(e.target.value)}
                                    className="flex-1 px-3 py-2 text-xs font-semibold rounded-xl border border-amber-300 bg-white"
                                >
                                    <option value="">-- Pilih Armada Bus Anda --</option>
                                    {buses.map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {b.plate_number} — {b.route?.code || 'Trayek'} ({b.operator_name}) [Supir: {b.driver_name || 'Kosong'}]
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={handleClaimBus}
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-colors"
                                >
                                    Aktifkan Armada Ini
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Cockpit Status Header */}
                            <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 sm:p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#0C4A9E] flex items-center justify-center shrink-0">
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7h8m-8 4h8m-9 8v1a1 1 0 001 1h1a1 1 0 001-1v-1h8v1a1 1 0 001 1h1a1 1 0 001-1v-1a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v11a2 2 0 002 2z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold text-lg text-slate-900 tracking-wider">
                                                {currentBus.plate_number}
                                            </span>
                                            <span
                                                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border flex items-center gap-1.5 ${isDutyActive
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                                    : 'bg-slate-100 text-slate-600 border-slate-300'
                                                    }`}
                                            >
                                                <span className={`w-2 h-2 rounded-full ${isDutyActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                                                <span>{isDutyActive ? 'STATUS: AKTIF (BEROPERASI)' : 'STATUS: NON-AKTIF (OFF / POOL)'}</span>
                                            </span>
                                            <span className="text-xs text-slate-300">|</span>
                                            <span className="text-xs font-semibold text-[#0C4A9E]">
                                                {currentBus.route?.name || 'Rute Transit Aktif'}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                                            <span>Pengemudi: <strong>{user?.name || currentBus.driver_name}</strong></span>
                                            {user?.id && (
                                                <span className="px-1.5 py-0.2 rounded bg-slate-100 border border-slate-200 font-mono font-black text-[10px] text-slate-700" title="User ID Head Unit">
                                                    ID: #{user.id}
                                                </span>
                                            )}
                                            {user?.nip && (
                                                <span className="px-1.5 py-0.2 rounded bg-indigo-50 border border-indigo-200 font-mono font-bold text-[10px] text-indigo-700" title="NIP Driver Head Unit">
                                                    NIP: {user.nip}
                                                </span>
                                            )}
                                            <span className="px-1.5 py-0.2 rounded bg-emerald-50 border border-emerald-200 font-mono font-bold text-[10px] text-emerald-700" title="PIN Layar Sentuh Head Unit Bus">
                                                PIN HEAD UNIT: {user?.headunit_pin || '123456'}
                                            </span>
                                            <span>• Operator: {currentBus.operator_name}</span>
                                        </p>
                                    </div>
                                </div>

                                {/* Mulai / Akhiri Dinas Action Button, QRIS Trigger & Live Telematics Clock */}
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsClaimModalOpen(true)}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1 cursor-pointer border border-slate-200"
                                        title="Ganti armada bus dinas yang Anda kemudikan hari ini"
                                    >
                                        <span>🔁</span>
                                        <span>Ganti Bus</span>
                                    </button>

                                    <div className="bg-slate-900 text-emerald-400 font-mono font-bold text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 flex items-center gap-2 shadow-2xs">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                        <span>{currentTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} WIB</span>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setIsQrisModalOpen(true)}
                                        className="px-3 py-1.5 rounded-lg bg-[#0C4A9E] hover:bg-[#093a7d] text-white font-semibold text-xs transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer"
                                        title="Buka kode QRIS Bus di layar untuk di-scan penumpang"
                                    >
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                        </svg>
                                        <span>Tampilkan QRIS Bus</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleDutyToggle}
                                        className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all shadow-xs flex items-center gap-1.5 cursor-pointer border ${isDutyActive
                                            ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-500 shadow-rose-600/20'
                                            : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500 shadow-emerald-600/20'
                                            }`}
                                        title={isDutyActive ? 'Nonaktifkan kendaraan dan ubah status ke istirahat/pool' : 'Aktifkan kendaraan untuk mulai beroperasi di rute'}
                                    >
                                        <span>{isDutyActive ? '🛑 Nonaktifkan Kendaraan' : '🟢 Aktifkan Kendaraan'}</span>
                                    </button>
                                </div>
                            </div>
                        </>
                    )}

                    {/* Transaction-Based Passenger Counting Box */}
                    <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-4">
                        <div>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-slate-100">
                                <div>
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                                        <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                                        </svg>
                                        <span>Hitungan Penumpang Terlayani (Otomatis dari Transaksi Digital)</span>
                                    </span>
                                    <h3 className="text-xs font-medium text-slate-600 mt-0.5">
                                        Setiap transaksi Tap E-Money, Scan QRIS, & Tiket Aplikasi otomatis tercatat ke sistem Dishub.
                                    </h3>
                                </div>
                                <div className="text-right">
                                    <span
                                        className={`inline-block px-2.5 py-1 rounded-md text-xs font-semibold ${occupancyPercent > 85
                                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                            : occupancyPercent > 50
                                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                            }`}
                                    >
                                        {occupancyPercent > 85 ? 'Armada Padat' : occupancyPercent > 50 ? 'Muatan Sedang' : 'Tersedia'} ({occupancyPercent}%)
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mt-3">
                                <div>
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-3xl sm:text-4xl font-bold text-slate-900 font-mono">
                                            {currentBus.current_passengers}
                                        </span>
                                        <span className="text-sm font-medium text-slate-500 font-mono">
                                            / {currentBus.capacity} Kursi Terisi
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Sisa ketersediaan: <strong>{Math.max(0, currentBus.capacity - currentBus.current_passengers)} kursi kosong</strong>
                                    </p>
                                </div>

                                {/* Mini Transaction Summary Pill */}
                                <div className="flex items-center gap-2 text-xs bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
                                    <span className="font-medium text-slate-500">Rekap:</span>
                                    <span className="font-semibold text-emerald-700">{stats?.transactionBreakdown?.emoney ?? 0} E-Money</span>
                                    <span className="text-slate-300">•</span>
                                    <span className="font-semibold text-[#0C4A9E]">{stats?.transactionBreakdown?.qris ?? 0} QRIS</span>
                                    <span className="text-slate-300">•</span>
                                    <span className="font-semibold text-indigo-700">{stats?.transactionBreakdown?.app ?? 0} Aplikasi</span>
                                </div>
                            </div>

                            {/* Occupancy Progress Bar */}
                            <div className="mt-3 w-full h-2.5 rounded-full bg-slate-100 overflow-hidden p-0.5 border border-slate-200">
                                <div
                                    className={`h-full rounded-full transition-all duration-300 ${occupancyPercent > 85
                                        ? 'bg-rose-500'
                                        : occupancyPercent > 50
                                            ? 'bg-amber-500'
                                            : 'bg-emerald-500'
                                        }`}
                                    style={{ width: `${Math.min(100, occupancyPercent)}%` }}
                                />
                            </div>
                        </div>

                        {/* 4 TRANSACTION BOARDING BUTTONS */}
                        <div>
                            <p className="text-xs font-semibold text-slate-600 mb-2.5">
                                Validasi Pembayaran Penumpang Naik & Turun:
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                {/* Tombol 1: E-Money (TOB - Tap On Bus) */}
                                <button
                                    type="button"
                                    onClick={() => handlePassengerChange(1, 'E-Money (Tap on Bus)')}
                                    disabled={currentBus.current_passengers >= currentBus.capacity}
                                    className="p-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 disabled:opacity-50 text-white flex flex-col items-center justify-center text-center shadow-2xs transition-all space-y-1.5 cursor-pointer border border-emerald-500"
                                >
                                    <svg className="w-5 h-5 text-emerald-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                    </svg>
                                    <span className="text-xs sm:text-sm font-bold tracking-wide">+1 Tap E-Money</span>
                                    <span className="text-[10px] text-emerald-100 font-normal">
                                        Flazz / Mandiri / TapCash / Brizzi
                                    </span>
                                </button>

                                {/* Tombol 2: Scan QRIS Dinamis */}
                                <div className="flex flex-col">
                                    <button
                                        type="button"
                                        onClick={() => setIsQrisModalOpen(true)}
                                        disabled={currentBus.current_passengers >= currentBus.capacity}
                                        className="p-3.5 rounded-xl bg-[#0C4A9E] hover:bg-[#093a7d] active:scale-98 disabled:opacity-50 text-white flex flex-col items-center justify-center text-center shadow-2xs transition-all space-y-1.5 cursor-pointer border border-blue-600 flex-1"
                                        title="Buka QRIS untuk di-scan penumpang"
                                    >
                                        <svg className="w-5 h-5 text-blue-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                        </svg>
                                        <span className="text-xs sm:text-sm font-bold tracking-wide">Tampilkan QRIS</span>
                                        <span className="text-[10px] text-blue-100 font-normal">
                                            Buka Layar QR Penumpang
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handlePassengerChange(1, 'QRIS Dinamis')}
                                        disabled={currentBus.current_passengers >= currentBus.capacity}
                                        className="mt-1.5 py-1 px-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0C4A9E] text-[11px] font-semibold border border-blue-200 transition-colors flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                                        title="Langsung catat 1 tiket QRIS"
                                    >
                                        <span>+1 Bayar Langsung</span>
                                    </button>
                                </div>

                                {/* Tombol 3: Scan Tiket Aplikasi Mobile */}
                                <button
                                    type="button"
                                    onClick={() => handlePassengerChange(1, 'Aplikasi Lalampah')}
                                    disabled={currentBus.current_passengers >= currentBus.capacity}
                                    className="p-3.5 rounded-xl bg-slate-800 hover:bg-slate-900 active:scale-98 disabled:opacity-50 text-white flex flex-col items-center justify-center text-center shadow-2xs transition-all space-y-1.5 cursor-pointer border border-slate-700"
                                >
                                    <svg className="w-5 h-5 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                                    </svg>
                                    <span className="text-xs sm:text-sm font-bold tracking-wide">+1 Tiket Aplikasi</span>
                                    <span className="text-[10px] text-slate-300 font-normal">
                                        Tiket Digital Mobile Lalampah
                                    </span>
                                </button>

                                {/* Tombol 4: Penumpang Turun */}
                                <button
                                    type="button"
                                    onClick={() => handlePassengerChange(-1)}
                                    disabled={currentBus.current_passengers <= 0}
                                    className="p-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-98 disabled:opacity-50 text-white flex flex-col items-center justify-center text-center shadow-2xs transition-all space-y-1.5 cursor-pointer border border-rose-500"
                                >
                                    <svg className="w-5 h-5 text-rose-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                    </svg>
                                    <span className="text-xs sm:text-sm font-bold tracking-wide">-1 Penumpang Turun</span>
                                    <span className="text-[10px] text-rose-100 font-normal">
                                        Tekan saat penumpang keluar bus
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* Recent Transactions List on this bus */}
                        {busTransactions.length > 0 && (
                            <div className="pt-3 border-t border-slate-100">
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
                                    <span>Log Transaksi Masuk Terkini:</span>
                                    <span className="text-slate-400 font-normal">Sinkron ke Dishub & Operator</span>
                                </p>
                                <div className="space-y-1.5">
                                    {busTransactions.map((tx) => (
                                        <div
                                            key={tx.id}
                                            className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                                                    {tx.payment_method?.includes('E-Money') || tx.payment_method?.includes('Tap') ? (
                                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                                        </svg>
                                                    ) : tx.payment_method?.includes('QRIS') ? (
                                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                                        </svg>
                                                    ) : (
                                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                                                        </svg>
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="font-mono font-bold text-xs text-slate-800">
                                                        {tx.ticket_code}
                                                    </p>
                                                    <p className="text-[10px] text-slate-500">
                                                        {tx.payment_method}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-bold text-emerald-700 text-xs">
                                                    Rp {Number(tx.fare || 5000).toLocaleString('id-ID')}
                                                </p>
                                                <p className="text-[10px] text-slate-400 font-mono">
                                                    {new Date(tx.created_at || tx.issued_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* PANIC SOS BUTTON */}
                        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-rose-50/70 p-3.5 rounded-xl border border-rose-200">
                            <div className="flex items-center gap-3 text-left">
                                <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                </div>
                                <div>
                                    <h4 className="font-bold text-rose-900 text-xs">
                                        Tombol Sinyal Darurat (Panic SOS)
                                    </h4>
                                    <p className="text-xs text-rose-700">
                                        Tekan jika terjadi kendala teknis darurat, kecelakaan, atau gangguan keamanan.
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleTriggerSos}
                                className="w-full sm:w-auto px-4 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs uppercase tracking-wider shadow-2xs transition-colors shrink-0 cursor-pointer flex items-center justify-center gap-1.5"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                <span>Kirim Sinyal SOS</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB: RIWAYAT TARIKAN & TRANSAKSI HARIAN (Catatan Keuangan) */}
            {(activeTab === 'riwayat_tarikan' || activeTab === 'transaksi_harian') && (
                <div className="space-y-3">
                    {/* Ringkasan Finansial Harian Bus Ini */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div className="bg-gradient-to-br from-emerald-600 to-teal-800 text-white p-4 rounded-xl shadow-xs">
                            <div className="flex items-center justify-between text-xs text-emerald-100 mb-1">
                                <span>Pendapatan Bus Hari Ini</span>
                                <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-mono font-bold">Reset 00:00</span>
                            </div>
                            <div className="text-xl sm:text-2xl font-black font-mono">
                                Rp {todayBusRevenue.toLocaleString('id-ID')}
                            </div>
                            <p className="text-[11px] text-emerald-100 mt-1">
                                Dari <strong>{todayBusTickets.length}</strong> transaksi tap penumpang hari ini
                            </p>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
                            <div className="text-xs font-medium text-slate-500 mb-1">Total Penumpang Hari Ini</div>
                            <div className="text-xl sm:text-2xl font-bold text-slate-900">
                                {todayBusTickets.length} Orang
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1">
                                Di armada <span className="font-mono font-bold text-slate-700">{currentBus?.plate_number || '-'}</span>
                            </p>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
                            <div className="text-xs font-medium text-slate-500 mb-1">Keterisian & Kapasitas</div>
                            <div className="text-xl sm:text-2xl font-bold text-slate-900">
                                {busCurrentPassengers} <span className="text-sm font-normal text-slate-400">/ {busCapacity} Kursi</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden">
                                <div
                                    className="bg-emerald-500 h-full rounded-full transition-all"
                                    style={{ width: `${Math.min(100, occupancyPercent)}%` }}
                                />
                            </div>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
                            <div className="text-xs font-medium text-slate-500 mb-1">Total Akumulasi Armada</div>
                            <div className="text-xl sm:text-2xl font-bold text-[#0C4A9E]">
                                Rp {totalBusRevenue.toLocaleString('id-ID')}
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1">
                                Total {busTicketsAll.length} tiket tercatat di armada ini
                            </p>
                        </div>
                    </div>

                    {/* Manifest Penumpang & Filter */}
                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
                        <div className="p-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div>
                                <h3 className="font-bold text-slate-900 text-xs sm:text-sm">Manifest Perjalanan & Riwayat Tarikan Penumpang</h3>
                                <p className="text-xs text-slate-500">Log transaksi tiket elektronik dan penumpang naik di armada {currentBus?.plate_number || ''}</p>
                            </div>
                            <div className="flex items-center gap-1.5 bg-slate-100 p-0.5 rounded-lg text-xs">
                                <button
                                    type="button"
                                    onClick={() => setHistoryFilter('TODAY')}
                                    className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${historyFilter === 'TODAY' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                >
                                    Hari Ini ({todayBusTickets.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setHistoryFilter('ALL')}
                                    className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${historyFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                >
                                    Semua ({busTicketsAll.length})
                                </button>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 text-slate-600 text-xs font-semibold border-b border-slate-200">
                                    <tr>
                                        <th className="px-3.5 py-2.5">Waktu Tap</th>
                                        <th className="px-3.5 py-2.5">Kode Tiket</th>
                                        <th className="px-3.5 py-2.5">Metode Bayar</th>
                                        <th className="px-3.5 py-2.5 text-center">Tarif</th>
                                        <th className="px-3.5 py-2.5 text-center">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700">
                                    {displayBusTickets.length > 0 ? (
                                        displayBusTickets.map((t) => {
                                            const time = t.created_at ? new Date(t.created_at) : new Date();
                                            const isToday = time.toDateString() === new Date().toDateString();
                                            return (
                                                <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                                                    <td className="px-3.5 py-2.5 font-mono text-slate-600 whitespace-nowrap">
                                                        <div className="font-bold text-slate-800">
                                                            {time.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                                                        </div>
                                                        <div className="text-[10px] text-slate-400">
                                                            {isToday ? 'Hari ini' : time.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}
                                                        </div>
                                                    </td>
                                                    <td className="px-3.5 py-2.5 font-mono font-bold text-[#0C4A9E]">
                                                        {t.ticket_code}
                                                    </td>
                                                    <td className="px-3.5 py-2.5">
                                                        <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-medium border border-slate-200">
                                                            {t.payment_method || 'Tap On Bus'}
                                                        </span>
                                                    </td>
                                                    <td className="px-3.5 py-2.5 text-center font-bold text-slate-900 font-mono">
                                                        Rp {Number(t.fare || 0).toLocaleString('id-ID')}
                                                    </td>
                                                    <td className="px-3.5 py-2.5 text-center">
                                                        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                            Sah / Terpakai
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                                                Belum ada rekaman tarikan tiket pada armada ini untuk periode yang dipilih.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB: DEDICATED LAYAR QRIS PENUMPANG (1 UNIT BIS 1 BARCODE PEMBAYARAN) */}
            {activeTab === 'qris_display' && (
                <div className="max-w-xl mx-auto space-y-4">
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs text-center space-y-4">
                        {/* Header Official QRIS Dishub */}
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                            <div className="flex items-center gap-2.5 text-left">
                                <span className="px-3 py-1 rounded bg-rose-600 text-white font-black text-xs tracking-wider">
                                    QRIS
                                </span>
                                <div>
                                    <div className="flex items-center gap-1.5">
                                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide">
                                            Layar Pembayaran Penumpang
                                        </h3>
                                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-blue-100 text-[#0C4A9E]">
                                            1 BIS 1 BARCODE
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-slate-500">
                                        Scan dengan aplikasi Lalampah, GoPay, OVO, ShopeePay, Dana, BCA, atau Bank bjb
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handlePrintBusQr}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                                title="Cetak Stiker Barcode Resmi untuk ditempel di armada bus fisik"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                                </svg>
                                <span>Cetak Stiker Bus</span>
                            </button>
                        </div>

                        {/* Jurusan & Trayek Resmi Context */}
                        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-3 text-left">
                            <div className="flex items-center justify-between text-[11px] font-bold text-blue-700 uppercase tracking-wide mb-1">
                                <span>Jurusan Trayek Bus Ini</span>
                                <span className="bg-[#0C4A9E] text-white px-2 py-0.5 rounded text-[10px] font-mono">
                                    {currentBus.route?.code || 'TMB-01'}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
                                <span>{currentBus.route?.origin || 'Pemberangkatan'}</span>
                                <span className="text-[#0C4A9E]">&rarr;</span>
                                <span>{currentBus.route?.destination || 'Terminus Tujuan'}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1">
                                Unit: <strong className="font-mono text-slate-800">{currentBus.plate_number}</strong> &bull; {currentBus.operator_name || 'Trans Metro Bandung'} &bull; Tarif Flat: <strong className="text-emerald-700 font-mono">Rp {Number(currentBus.route?.fare || 5000).toLocaleString('id-ID')}</strong>
                            </p>
                        </div>

                        {/* Large QR Display */}
                        <div className="bg-white border-2 border-slate-900 rounded-2xl p-5 shadow-inner inline-block w-full max-w-xs mx-auto">
                            <div className="relative inline-block">
                                {(() => {
                                    const { origin: qrOrigin, destination: qrDest } = getRouteEndpoints(currentBus?.route);
                                    return (
                                        <img
                                            src={`https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=6&data=${encodeURIComponent(
                                                `LALAMPAH-BUS:${currentBus.id}:${currentBus.plate_number}:${currentBus.route?.code || 'TMB-01'}:${qrOrigin}:${qrDest}:${currentBus.route?.fare || 5000}`
                                            )}`}
                                            alt={`Barcode Pembayaran Bus ${currentBus.plate_number}`}
                                            className="w-56 h-56 sm:w-64 sm:h-64 mx-auto rounded-lg bg-white"
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = '/images/sample_qris.png';
                                            }}
                                        />
                                    );
                                })()}
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <div className="w-10 h-10 rounded-lg bg-white border border-slate-300 flex items-center justify-center shadow-xs p-1">
                                        <img src="/images/logo_lalampah.png" alt="Lalampah" className="w-full h-full object-contain" />
                                    </div>
                                </div>
                            </div>
                            <p className="text-xs font-bold text-slate-800 mt-3 font-mono">
                                {currentBus.plate_number}
                            </p>
                            <p className="text-[11px] font-bold text-[#0C4A9E]">
                                Jurusan: {currentBus.route?.origin} &rarr; {currentBus.route?.destination}
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                ID Armada: BUS-{String(currentBus.id).padStart(3, '0')} &bull; Pengemudi: {currentBus.driver_name || user.name}
                            </p>
                        </div>

                        {/* Live Occupancy Status */}
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                            <span className="text-slate-600">Sisa Kuota Kursi Penumpang:</span>
                            <span className="font-bold text-slate-900 font-mono">
                                {Math.max(0, currentBus.capacity - currentBus.current_passengers)} dari {currentBus.capacity} Kursi
                            </span>
                        </div>

                        {/* Confirmation Button for Driver/Conductor */}
                        <div className="space-y-2 pt-1">
                            <button
                                type="button"
                                onClick={() => handlePassengerChange(1, `Barcode Bus ${currentBus.plate_number}`)}
                                disabled={currentBus.current_passengers >= currentBus.capacity}
                                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <svg className="w-4 h-4 text-emerald-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                <span>Simulasi Scan Barcode Penumpang (+1 Penumpang)</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB: PANIC SOS PROTOKOL (FR-DRV-004) */}
            {activeTab === 'panic_sos' && (
                <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-4 text-center max-w-lg mx-auto">
                    <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <div className="space-y-1">
                        <h2 className="text-base sm:text-lg font-bold text-slate-900">
                            Pusat Komunikasi Darurat Armada (SOS)
                        </h2>
                        <p className="text-xs text-slate-600 leading-normal">
                            Notifikasi darurat akan langsung terkirim ke Command Center Dishub Bandung beserta koordinat GPS armada.
                        </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-left space-y-1">
                        <p className="font-bold text-slate-800">Kontak Darurat:</p>
                        <p>• Call Center Dishub: <strong>(022) 522-0749</strong></p>
                        <p>• Polrestabes Bandung: <strong>110</strong></p>
                        <p>• Ambulans Dinkes: <strong>119</strong></p>
                    </div>

                    <button
                        type="button"
                        onClick={handleTriggerSos}
                        className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-2xs transition-colors uppercase tracking-wider cursor-pointer flex items-center justify-center gap-2"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <span>Kirim Sinyal Darurat Sekarang</span>
                    </button>
                </div>
            )}

            {/* TAB: PETA TELEMATIKA & HALTE */}
            {activeTab === 'armada' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <h3 className="font-extrabold text-slate-900 text-sm">
                                    Peta Radar Telematika Armada & Koridor Dinas
                                </h3>
                            </div>
                            <p className="text-[10px] text-slate-500">
                                Unit: <strong>{currentBus.plate_number}</strong> ({currentBus.route?.name || 'TMB Koridor 2'}) • Sinyal GPS Terkoneksi ke Dishub
                            </p>
                        </div>
                        <span className="font-mono text-emerald-800 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 text-xs">
                            GPS Live: {Number(currentBus.current_lat || -6.9031).toFixed(4)}, {Number(currentBus.current_lng || 107.6567).toFixed(4)}
                        </span>
                    </div>

                    {/* Interactive Real-Time Map */}
                    <RealTimeTransitMap
                        routes={routes}
                        buses={buses}
                        stops={stops}
                        selectedBus={currentBus}
                        onSelectBus={onSelectBus}
                        height="440px"
                    />

                    {/* Halte Checkpoints on Driver's Corridor */}
                    <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3">
                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                            Titik Pemberhentian / Halte Rute Anda
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                            {(stops.filter(s => s.transit_route_id === currentBus.transit_route_id).length > 0
                                ? stops.filter(s => s.transit_route_id === currentBus.transit_route_id)
                                : stops.slice(0, 5)
                            ).map((st, idx) => (
                                <div
                                    key={st.id || idx}
                                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="w-5 h-5 rounded-full bg-[#0C4A9E] text-white flex items-center justify-center text-[10px] font-black">
                                            {idx + 1}
                                        </span>
                                        <span className="text-[9px] font-bold text-slate-400 uppercase">
                                            {st.has_shelter ? 'Shelter' : 'Plang'}
                                        </span>
                                    </div>
                                    <p className="font-bold text-slate-800 truncate">
                                        {st.name}
                                    </p>
                                    <p className="text-[10px] text-slate-500 font-mono">
                                        {Number(st.latitude).toFixed(4)}, {Number(st.longitude).toFixed(4)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* TAB: WARTA DISHUB & REKAYASA ARUS */}
            {activeTab === 'cms_berita' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs">
                        <h3 className="font-extrabold text-slate-900 text-sm">
                            Warta Dishub & Rekayasa Arus Lalu Lintas
                        </h3>
                        <p className="text-[10px] text-slate-500">
                            Pemberitahuan resmi lalu lintas, penutupan jalan, dan kebijakan operasional khusus pengemudi
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {news.map((item) => (
                            <div
                                key={item.id}
                                className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between space-y-3 hover:border-[#0C4A9E] transition-colors"
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200">
                                            {item.category || 'INFO DISHUB'}
                                        </span>
                                        <span className="text-[10px] text-slate-400 font-mono">
                                            {item.read_time || '2 Menit'}
                                        </span>
                                    </div>
                                    <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm line-clamp-2">
                                        {item.title}
                                    </h4>
                                    <p className="text-[11px] text-slate-600 line-clamp-3 leading-relaxed">
                                        {item.summary || item.content}
                                    </p>
                                </div>

                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                                    <span>Oleh: <strong>{item.author || 'Dishub Bandung'}</strong></span>
                                    <span>Resmi</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* MODAL DISPLAY QRIS BUS */}
            {isQrisModalOpen && (
                <div
                    onClick={() => setIsQrisModalOpen(false)}
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl max-w-sm sm:max-w-md w-full max-h-[94vh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4"
                    >
                        {/* Header: Official QRIS Header */}
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2.5">
                                <span className="px-2.5 py-1 rounded bg-rose-600 text-white font-black text-xs tracking-wider">
                                    QRIS
                                </span>
                                <div>
                                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                                        Pembayaran Non-Tunai QRIS
                                    </h4>
                                    <p className="text-[10px] text-slate-500">
                                        BLUD Angkutan Dishub Kota Bandung
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsQrisModalOpen(false)}
                                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center font-bold text-lg transition-colors"
                            >
                                &times;
                            </button>
                        </div>

                        {/* Merchant Details Box */}
                        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-center space-y-0.5">
                            <p className="text-xs font-bold text-slate-800">
                                {currentBus.operator_name || 'Trans Metro Bandung'}
                            </p>
                            <p className="text-xs font-mono font-semibold text-[#0C4A9E]">
                                Unit: {currentBus.plate_number} • {currentBus.route?.code || 'KOR-02'}
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono">
                                NMID: ID10200238192801 • Terminal A01
                            </p>
                        </div>

                        {/* QR Code Container */}
                        <div className="bg-white border-2 border-slate-900 rounded-2xl p-4 text-center space-y-3 shadow-inner">
                            <div className="relative inline-block">
                                {(() => {
                                    const { origin: qrOrigin, destination: qrDest } = getRouteEndpoints(currentBus?.route);
                                    return (
                                        <img
                                            src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=4&data=${encodeURIComponent(
                                                `LALAMPAH-BUS:${currentBus.id}:${currentBus.plate_number}:${currentBus.route?.code || 'TMB-01'}:${qrOrigin}:${qrDest}:${currentBus.route?.fare || 5000}`
                                            )}`}
                                            alt={`Barcode Pembayaran Bus ${currentBus.plate_number}`}
                                            className="w-48 h-48 sm:w-56 sm:h-56 mx-auto rounded-lg bg-white"
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = '/images/sample_qris.png';
                                            }}
                                        />
                                    );
                                })()}
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <div className="w-9 h-9 rounded-lg bg-white border border-slate-300 flex items-center justify-center shadow-xs p-1">
                                        <img src="/images/logo_lalampah.png" alt="Lalampah" className="w-full h-full object-contain" />
                                    </div>
                                </div>
                            </div>

                            <div className="border-t border-slate-100 pt-2">
                                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                                    Tarif Flat Penumpang Armada Ini
                                </span>
                                <span className="text-2xl font-bold text-slate-900 font-mono">
                                    Rp {Number(currentBus.route?.fare || 5000).toLocaleString('id-ID')}
                                </span>
                            </div>
                        </div>

                        {/* Instruction & Supported E-Wallets */}
                        <div className="text-center space-y-2">
                            <p className="text-xs text-slate-600 font-medium">
                                Arahkan kamera aplikasi Lalampah atau e-wallet penumpang ke kode barcode unik armada ini
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-slate-500">
                                <span className="px-1.5 py-0.5 rounded bg-blue-50 font-bold text-[#0C4A9E]">Lalampah App</span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">Bank bjb</span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">BCA</span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">Mandiri</span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">GoPay</span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">OVO</span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">ShopeePay</span>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="space-y-2 pt-1">
                            <button
                                type="button"
                                onClick={() => {
                                    handlePassengerChange(1, `Barcode Bus ${currentBus.plate_number}`);
                                }}
                                disabled={currentBus.current_passengers >= currentBus.capacity}
                                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <svg className="w-4 h-4 text-emerald-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                <span>Simulasi Scan Barcode (+1 Penumpang)</span>
                            </button>

                            <button
                                type="button"
                                onClick={handlePrintBusQr}
                                className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                                </svg>
                                <span>🖨️ Cetak Stiker Barcode Bus (Siap Tempel)</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsQrisModalOpen(false)}
                                className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                            >
                                Tutup Layar QRIS
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* MODAL GANTI / KLAIM ARMADA BUS DINAS */}
            {isClaimModalOpen && (
                <div
                    onClick={() => setIsClaimModalOpen(false)}
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                                <span className="text-xl">🚌</span>
                                <div>
                                    <h4 className="text-sm font-bold text-slate-900">
                                        Pilih / Ganti Armada Bus Dinas
                                    </h4>
                                    <p className="text-[11px] text-slate-500">
                                        Pilih nomor plat unit bus yang Anda kemudikan hari ini
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsClaimModalOpen(false)}
                                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center font-bold text-lg"
                            >
                                &times;
                            </button>
                        </div>

                        <form onSubmit={handleClaimBus} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                    Daftar Armada Tersedia
                                </label>
                                <select
                                    value={selectedClaimBusId || (currentBus?.id || '')}
                                    onChange={(e) => setSelectedClaimBusId(e.target.value)}
                                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-indigo-500 bg-white"
                                >
                                    {buses.map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {b.plate_number} — {b.route?.code || 'Trayek'} ({b.operator_name}) [Driver: {b.driver_name || 'Kosong'}]
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                                <p className="font-semibold text-slate-800">Catatan Penugasan:</p>
                                <p>• Bus yang Anda pilih akan langsung terhubung ke dashboard Anda.</p>
                                <p>• Penumpang yang tap atau scan di bus ini akan tercatat atas dinas Anda.</p>
                            </div>

                            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsClaimModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md cursor-pointer"
                                >
                                    Aktifkan Bus Ini
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmModal
                show={confirmSosOpen}
                title="Aktifkan Sinyal Panic SOS Darurat?"
                message="Sinyal alarm darurat dan titik koordinat GPS armada Anda akan segera dikirimkan ke Command Center Dishub Kota Bandung dan operator."
                confirmLabel="Kirim Sinyal SOS"
                variant="danger"
                onConfirm={executeTriggerSos}
                onCancel={() => setConfirmSosOpen(false)}
            />
        </div>
    );
}
