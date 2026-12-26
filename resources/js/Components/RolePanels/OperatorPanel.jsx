import React, { useState, useEffect, useRef } from 'react';
import RealTimeTransitMap from '@/Components/RealTimeTransitMap';
import ServicePerformanceCharts from '@/Components/ServicePerformanceCharts';
import Pagination from '@/Components/Pagination';
import ConfirmModal from '@/Components/ConfirmModal';
import { getRouteEndpoints } from '@/Utils/busUtils';
import { triggerToast } from '@/Components/ToastContainer';
import { useForm, usePage, router } from '@inertiajs/react';

// Haversine Distance in Meters
function getDistanceMeters(lat1, lon1, lat2, lon2) {
    if (!lat1 || !lon1 || !lat2 || !lon2) return 999999;
    const R = 6371e3; // Earth radius in meters
    const phi1 = (Number(lat1) * Math.PI) / 180;
    const phi2 = (Number(lat2) * Math.PI) / 180;
    const deltaPhi = ((Number(lat2) - Number(lat1)) * Math.PI) / 180;
    const deltaLambda = ((Number(lon2) - Number(lon1)) * Math.PI) / 180;

    const a =
        Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
        Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}

// Radar Sonar Sound Feedback via Web Audio API
const playProximityRadarPing = () => {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.15); // G5
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.45);
    } catch (_) {}
};

export default function OperatorPanel({
    stats,
    buses = [],
    routes = [],
    stops = [],
    tickets = [],
    news = [],
    driversList = [],
    activeTab,
    setActiveTab,
    onSelectBus,
    onSelectRoute,
}) {
    const pageUser = usePage()?.props?.auth?.user;
    const user = pageUser;
    const operatorName = user?.name?.includes('DAMRI') ? 'DAMRI' : (user?.name || 'Operator Armada');

    // Filter buses owned or managed by this operator (or all if general)
    const operatorBuses = (Array.isArray(buses) ? buses : []).filter((b) =>
        b?.operator_name?.toLowerCase().includes('damri') ||
        b?.operator_name?.toLowerCase().includes(operatorName.toLowerCase()) ||
        (Array.isArray(buses) && buses.length <= 10)
    );

    const allowedTabs = ['overview', 'armada', 'manajemen_bus', 'koridor', 'transaksi_harian', 'laporan_ritase', 'cms_berita'];
    const currentTab = allowedTabs.includes(activeTab) ? activeTab : 'overview';

    // Pagination states
    const [selectedBusQr, setSelectedBusQr] = useState(null);
    const [busPage, setBusPage] = useState(1);
    const [busPageSize, setBusPageSize] = useState(5);
    const [reportPage, setReportPage] = useState(1);
    const [reportPageSize, setReportPageSize] = useState(5);

    // Operator Daily Transactions State
    const [operatorTicketSearch, setOperatorTicketSearch] = useState('');
    const [operatorTicketDateFilter, setOperatorTicketDateFilter] = useState('ALL');
    const [operatorTicketBusFilter, setOperatorTicketBusFilter] = useState('ALL');
    const [operatorTicketPage, setOperatorTicketPage] = useState(1);
    const [operatorTicketPageSize, setOperatorTicketPageSize] = useState(5);

    const safeTickets = Array.isArray(tickets) ? tickets : [];
    const operatorBusIds = new Set(operatorBuses.map((b) => b.id));
    const operatorFleetTickets = safeTickets.filter((t) => !t.bus_id || operatorBusIds.has(t.bus_id) || operatorBuses.length <= 10);

    const filteredOperatorTickets = operatorFleetTickets.filter((t) => {
        if (!t) return false;
        const tDate = t.created_at ? new Date(t.created_at) : new Date();
        const today = new Date();
        const isToday = tDate.toDateString() === today.toDateString();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const isYesterday = tDate.toDateString() === yesterday.toDateString();

        if (operatorTicketDateFilter === 'TODAY' && !isToday) return false;
        if (operatorTicketDateFilter === 'YESTERDAY' && !isYesterday) return false;
        if (operatorTicketBusFilter !== 'ALL' && String(t.bus_id) !== String(operatorTicketBusFilter)) return false;

        if (operatorTicketSearch.trim()) {
            const q = operatorTicketSearch.toLowerCase();
            const codeMatch = t.ticket_code?.toLowerCase().includes(q);
            const userMatch = t.user?.name?.toLowerCase().includes(q);
            const routeMatch = t.route?.name?.toLowerCase().includes(q) || t.route?.code?.toLowerCase().includes(q);
            const methodMatch = t.payment_method?.toLowerCase().includes(q);
            const busMatch = t.bus?.plate_number?.toLowerCase().includes(q);
            return codeMatch || userMatch || routeMatch || methodMatch || busMatch;
        }
        return true;
    });

    const paginatedOperatorTickets = filteredOperatorTickets.slice(
        (operatorTicketPage - 1) * operatorTicketPageSize,
        operatorTicketPage * operatorTicketPageSize
    );

    const todayOperatorTickets = operatorFleetTickets.filter((t) => {
        if (!t?.created_at) return true;
        return new Date(t.created_at).toDateString() === new Date().toDateString();
    });
    const todayOperatorRevenue = todayOperatorTickets.reduce((sum, t) => sum + Number(t.fare || 0), 0);
    const todayOperatorQris = todayOperatorTickets.filter((t) => (t.payment_method || '').toLowerCase().includes('qris')).length;
    const todayOperatorEmoney = todayOperatorTickets.filter((t) => (t.payment_method || '').toLowerCase().includes('money') || (t.payment_method || '').toLowerCase().includes('tap')).length;

    const paginatedOperatorBuses = operatorBuses.slice((busPage - 1) * busPageSize, busPage * busPageSize);
    const paginatedReportBuses = operatorBuses.slice((reportPage - 1) * reportPageSize, reportPage * reportPageSize);

    // Radar Proximity Detection State & Cache
    const notifiedApproachesRef = useRef(new Map());
    const [recentArrivals, setRecentArrivals] = useState([]);

    // Deteksi Halte Utama / Hub
    const isMainStop = (stop) => {
        if (!stop || !stop.name) return false;
        const n = stop.name.toLowerCase();
        return (
            n.includes('terminal') ||
            n.includes('alun-alun') ||
            n.includes('stasiun') ||
            n.includes('balai kota') ||
            n.includes('hub') ||
            n.includes('dago') ||
            n.includes('cibiru') ||
            n.includes('elang') ||
            n.includes('leuwipanjang') ||
            n.includes('cicaheum')
        );
    };

    const mainStops = (Array.isArray(stops) ? stops : []).filter(isMainStop);

    // Watcher: Deteksi Armada Mendekati Halte Utama (Radius <= 600 meter)
    useEffect(() => {
        if (!mainStops.length || !operatorBuses.length) return;
        const now = Date.now();

        operatorBuses.forEach((bus) => {
            if (bus.status !== 'active' || !bus.current_lat || !bus.current_lng) return;

            mainStops.forEach((stop) => {
                const dist = getDistanceMeters(
                    bus.current_lat,
                    bus.current_lng,
                    stop.latitude,
                    stop.longitude
                );

                // Jarak mendekati: bus terdeteksi dalam jangkauan radar halte utama (<= 750 meter)
                if (dist <= 750) {
                    const cacheKey = `${bus.id}-${stop.id}`;
                    const lastNotified = notifiedApproachesRef.current.get(cacheKey) || 0;

                    // Batasi jeda notifikasi per bus-halte: minimal 60 detik (60.000 ms) agar responsif
                    if (now - lastNotified > 60000) {
                        notifiedApproachesRef.current.set(cacheKey, now);

                        playProximityRadarPing();

                        const roundedDist = Math.round(dist);
                        const routeName = bus.route?.code || bus.route?.name || 'Trayek';
                        const isAtStop = roundedDist <= 40;

                        triggerToast({
                            type: 'info',
                            title: isAtStop ? `📡 Unit Merapat di ${stop.name}!` : `📡 Unit Mendekati ${stop.name}!`,
                            message: isAtStop
                                ? `Armada ${bus.plate_number} (${routeName}) telah tiba dan merapat di ${stop.name}. Muatan: ${bus.current_passengers || 0}/${bus.capacity || 40} kursi.`
                                : `Armada ${bus.plate_number} (${routeName}) terdeteksi ~${roundedDist}m menuju halte utama. Muatan: ${bus.current_passengers || 0}/${bus.capacity || 40} kursi.`,
                            duration: 6500,
                        });

                        window.dispatchEvent(
                            new CustomEvent('lalampah:notification', {
                                detail: {
                                    roles: ['operator', 'superadmin', 'petugas'],
                                    type: 'proximity',
                                    title: isAtStop ? `Armada Tiba di ${stop.name}` : `Armada Mendekati ${stop.name}`,
                                    message: isAtStop
                                        ? `Unit ${bus.plate_number} telah merapat di peron ${stop.name}.`
                                        : `Unit ${bus.plate_number} (~${roundedDist}m) segera merapat di ${stop.name}.`,
                                },
                            })
                        );

                        setRecentArrivals((prev) => [
                            {
                                id: 'arr-' + now,
                                plate: bus.plate_number,
                                stopName: stop.name,
                                distance: roundedDist,
                                time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                                load: `${bus.current_passengers || 0}/${bus.capacity || 40}`,
                            },
                            ...prev.slice(0, 4),
                        ]);
                    }
                }
            });
        });
    }, [operatorBuses, stops]);

    // Manual Simulation Trigger untuk Operator
    const handleSimulateProximityAlert = () => {
        const targetBus = operatorBuses[0] || { plate_number: 'D 7812 AB', current_passengers: 0, capacity: 40 };
        const targetStop = mainStops[0] || { name: 'Halte Terminal Leuwipanjang' };
        playProximityRadarPing();

        triggerToast({
            type: 'info',
            title: `📡 Radar: Unit Mendekati ${targetStop.name}!`,
            message: `[Simulasi Telematika] Armada ${targetBus.plate_number} terdeteksi ~350m dari ${targetStop.name}. Muatan: ${targetBus.current_passengers || 0}/${targetBus.capacity || 40} kursi.`,
            duration: 6000,
        });

        window.dispatchEvent(
            new CustomEvent('lalampah:notification', {
                detail: {
                    roles: ['operator', 'superadmin', 'petugas'],
                    type: 'proximity',
                    title: `Simulasi Radar: ${targetBus.plate_number}`,
                    message: `Armada mendekati ${targetStop.name} (~350m). Koordinasi petugas halte standby.`,
                },
            })
        );
    };

    // Modal state for Bus Inventory Form (FR-OPS-001)
    const [isBusModalOpen, setIsBusModalOpen] = useState(false);
    const [editingBus, setEditingBus] = useState(null);

    const busForm = useForm({
        id: null,
        plate_number: '',
        operator_name: 'Perum DAMRI Bandung',
        driver_name: '',
        driver_id: '',
        kir_expiry_date: '',
        transit_route_id: routes[0]?.id || '',
        capacity: 40,
        status: 'active',
    });

    const openCreateBus = () => {
        busForm.setData({
            id: null,
            plate_number: '',
            operator_name: 'Perum DAMRI Bandung',
            driver_name: '',
            driver_id: '',
            kir_expiry_date: '',
            transit_route_id: routes[0]?.id || '',
            capacity: 40,
            status: 'active',
        });
        setEditingBus(null);
        setIsBusModalOpen(true);
    };

    const openEditBus = (bus) => {
        busForm.setData({
            id: bus.id,
            plate_number: bus.plate_number,
            operator_name: bus.operator_name || 'Perum DAMRI Bandung',
            driver_name: bus.driver_name || '',
            driver_id: bus.driver_id || '',
            kir_expiry_date: bus.kir_expiry_date || '',
            transit_route_id: bus.transit_route_id || routes[0]?.id || '',
            capacity: bus.capacity || 40,
            status: bus.status || 'active',
        });
        setEditingBus(bus);
        setIsBusModalOpen(true);
    };

    const handleSaveBus = (e) => {
        e.preventDefault();
        busForm.post(route('web.operator.bus'), {
            preserveScroll: true,
            onSuccess: () => {
                setIsBusModalOpen(false);
                busForm.reset();
            },
        });
    };

    const [confirmState, setConfirmState] = useState({ show: false, title: '', message: '', onConfirm: null });

    const handleDeleteBus = (bus) => {
        setConfirmState({
            show: true,
            title: 'Hapus Armada Bus',
            message: `Yakin ingin menghapus armada bus ${bus.plate_number}? Data penugasan terkait unit ini akan dihapus.`,
            onConfirm: () => {
                setConfirmState((prev) => ({ ...prev, show: false }));
                router.delete(route('web.operator.bus.delete', bus.id), {
                    preserveScroll: true,
                });
            },
        });
    };

    return (
        <div className="space-y-3">
            {/* Header Badge (Hanya Ditampilkan di Beranda / Overview) */}
            {currentTab === 'overview' && (
                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-[#0C4A9E] shadow-xs shrink-0">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-sm font-extrabold text-[#0D1B34]">{operatorName} Bandung</h2>
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-blue-100 text-[#0C4A9E] border border-blue-200">
                                    Konsorsium BTS
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                                Pusat Operasional Armada & Rekonsiliasi Tarif Berbasis Layanan (Buy The Service)
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={handleSimulateProximityAlert}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold shadow-2xs transition-all cursor-pointer"
                            title="Uji coba alert saat unit armada mendekati Halte Utama Dishub"
                        >
                            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping shrink-0" />
                            <span>📡 Uji Radar Halte Utama</span>
                        </button>

                        <button
                            onClick={openCreateBus}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-bold shadow-xs transition-all hover:scale-[1.01] active:scale-[0.99]"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Tambah Unit Bus
                        </button>
                    </div>
                </div>
            )}

            {/* TAB: OVERVIEW / KINERJA LAYANAN */}
            {currentTab === 'overview' && (
                <div className="space-y-3">
                    {/* Performance Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200/80 shadow-xs">
                            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Total Armada Binaan</div>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-xl sm:text-2xl font-black text-[#0D1B34]">{operatorBuses.length}</span>
                                <span className="text-[10px] text-emerald-600 font-bold">Unit Terdaftar</span>
                            </div>
                            <div className="mt-1.5 text-[10px] text-slate-500 flex items-center justify-between border-t border-slate-50 pt-1">
                                <span>Aktif Beroperasi</span>
                                <span className="font-bold text-emerald-600">{operatorBuses.filter(b => b.status === 'active').length} Unit</span>
                            </div>
                        </div>

                        <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200/80 shadow-xs">
                            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">On-Time Performance (OTP)</div>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-xl sm:text-2xl font-black text-[#1EA75A]">{stats?.onTimeRate || 97.4}%</span>
                                <span className="text-[10px] text-emerald-600 font-bold">SLA Memenuhi</span>
                            </div>
                            <div className="mt-1.5 text-[10px] text-slate-500 flex items-center justify-between border-t border-slate-50 pt-1">
                                <span>Standar Dishub</span>
                                <span className="font-bold text-slate-700">&ge; 95.0%</span>
                            </div>
                        </div>

                        <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200/80 shadow-xs">
                            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Rata-rata Keterisian</div>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-xl sm:text-2xl font-black text-[#0C4A9E]">{stats?.occupancyRate || 68}%</span>
                                <span className="text-[10px] text-blue-600 font-bold">Load Factor</span>
                            </div>
                            <div className="mt-1.5 text-[10px] text-slate-500 flex items-center justify-between border-t border-slate-50 pt-1">
                                <span>Penumpang dari Transaksi</span>
                                <span className="font-bold text-slate-700">{stats?.totalPassengers || 32} Trx</span>
                            </div>
                        </div>

                        <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200/80 shadow-xs">
                            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Estimasi Klaim BTS Dishub</div>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-lg sm:text-xl font-black text-amber-600">Rp 18.450.000</span>
                            </div>
                            <div className="mt-1.5 text-[10px] text-slate-500 flex items-center justify-between border-t border-slate-50 pt-1">
                                <span>Dasar Tarif / KM</span>
                                <span className="font-bold text-slate-700">Rp 6.200 / km</span>
                            </div>
                        </div>
                    </div>

                    {/* Donut & Bar Performance Charts */}
                    <ServicePerformanceCharts
                        buses={operatorBuses}
                        stats={stats}
                        operatorName={operatorName}
                    />

                    {/* Fleet Radar Preview */}
                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                        <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h3 className="font-bold text-[#0D1B34] text-xs sm:text-sm">Radar Posisi Armada Operator (Live GPS)</h3>
                                <p className="text-[10px] text-slate-500">Pemantauan visual posisi unit secara interaktif</p>
                            </div>
                            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                5s Sinkron
                            </span>
                        </div>
                        <div className="relative">
                            <RealTimeTransitMap
                                buses={operatorBuses}
                                routes={routes}
                                stops={stops}
                                initialCenter={[-6.9175, 107.6191]}
                                initialZoom={13}
                                onBusSelect={onSelectBus}
                                height="520px"
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* TAB: FLEET RADAR */}
            {currentTab === 'armada' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                        <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h3 className="font-bold text-[#0D1B34] text-xs sm:text-sm">Peta Komando Armada Real-Time</h3>
                                <p className="text-[10px] text-slate-500">Pantau lokasi, supir yang bertugas, dan beban penumpang per bus</p>
                            </div>
                            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                                {operatorBuses.length} Unit Terpantau
                            </span>
                        </div>
                        <div className="relative">
                            <RealTimeTransitMap
                                buses={operatorBuses}
                                routes={routes}
                                stops={stops}
                                initialCenter={[-6.9175, 107.6191]}
                                initialZoom={13}
                                onBusSelect={onSelectBus}
                                height="520px"
                            />
                        </div>
                    </div>

                    {/* Grid of Buses (Compact Cards, Full-Width Responsive) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-2.5">
                        {operatorBuses.map((bus) => (
                            <div
                                key={bus.id}
                                onClick={() => onSelectBus?.(bus)}
                                className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs hover:border-[#0C4A9E] hover:shadow-xs transition-all cursor-pointer group"
                            >
                                <div className="flex items-start justify-between">
                                    <div>
                                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                            {bus.operator_name}
                                        </span>
                                        <h4 className="text-sm font-extrabold text-[#0D1B34] font-mono group-hover:text-[#0C4A9E] transition-colors">
                                            {bus.plate_number}
                                        </h4>
                                    </div>
                                    <span className={`px-2 py-0.2 rounded-full text-[9px] font-bold ${
                                        bus.status === 'active'
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}>
                                        {bus.status === 'active' ? 'Aktif Bertugas' : 'Idle / Istirahat'}
                                    </span>
                                </div>

                                <div className="mt-2 pt-1.5 border-t border-slate-100 space-y-0.5 text-[11px]">
                                    <div className="flex justify-between text-slate-600">
                                        <span className="text-slate-400 text-[10px]">Pengemudi:</span>
                                        <span className="font-semibold text-slate-800 text-[10px]">{bus.driver_name || 'Belum Ditugaskan'}</span>
                                    </div>
                                    <div className="flex justify-between text-slate-600">
                                        <span className="text-slate-400 text-[10px]">Trayek:</span>
                                        <span className="font-semibold text-[#0C4A9E] text-[10px] truncate max-w-[160px]">
                                            {bus.route?.name || `Rute #${bus.transit_route_id}`}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-slate-600">
                                        <span className="text-slate-400 text-[10px]">Keterisian:</span>
                                        <span className="font-bold text-slate-800 text-[10px]">
                                            {bus.current_passengers || 0} / {bus.capacity || 40} Kursi
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* TAB: MANAJEMEN BUS (INVENTARIS & ROSTER) */}
            {currentTab === 'manajemen_bus' && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div className="p-3.5 sm:p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                        <div>
                            <h3 className="font-bold text-[#0D1B34] text-sm">Inventaris Armada & Penugasan Supir</h3>
                            <p className="text-[10px] text-slate-500 mt-0.5">Daftar bus operasional di bawah manajemen {operatorName}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <a
                                href="/web/export/fleet"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                            >
                                <span>📊</span>
                                <span>Ekspor CSV/Excel</span>
                            </a>
                            <button
                                onClick={openCreateBus}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                Tambah Bus Baru
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50/80 text-slate-500 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200/80">
                                <tr>
                                    <th className="px-3.5 py-2.5">Plat Nomor</th>
                                    <th className="px-3.5 py-2.5">Pengemudi Roster</th>
                                    <th className="px-3.5 py-2.5">Trayek Koridor</th>
                                    <th className="px-3.5 py-2.5 text-center">Kapasitas</th>
                                    <th className="px-3.5 py-2.5 text-center">Uji KIR (Kelaikan)</th>
                                    <th className="px-3.5 py-2.5 text-center">Status Operasional</th>
                                    <th className="px-3.5 py-2.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {paginatedOperatorBuses.map((bus) => {
                                    const kirDate = bus.kir_expiry_date ? new Date(bus.kir_expiry_date) : null;
                                    const isKirExpired = kirDate && kirDate < new Date();
                                    const isKirSoon = kirDate && !isKirExpired && (kirDate - new Date()) / (1000 * 60 * 60 * 24) <= 30;

                                    return (
                                        <tr
                                            key={bus.id}
                                            onClick={() => onSelectBus?.(bus)}
                                            className="hover:bg-blue-50/60 transition-colors cursor-pointer group"
                                            title="Klik untuk membuka modal detail armada"
                                        >
                                            <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-900 group-hover:text-[#0C4A9E]">
                                                {bus.plate_number}
                                            </td>
                                            <td className="px-3.5 py-2.5">
                                                <div className="font-semibold text-slate-800">{bus.driver_name || 'Belum Ada'}</div>
                                                <div className="text-[10px] text-slate-400">ID: EMP-{bus.id}</div>
                                            </td>
                                            <td className="px-3.5 py-2.5">
                                                <div className="font-semibold text-[#0C4A9E]">
                                                    {bus.route?.code} - {bus.route?.name}
                                                </div>
                                                <div className="text-[10px] text-slate-400">{bus.route?.origin} &rarr; {bus.route?.destination}</div>
                                            </td>
                                            <td className="px-3.5 py-2.5 text-center font-bold text-slate-800">
                                                {bus.capacity || 40} Seat
                                            </td>
                                            <td className="px-3.5 py-2.5 text-center">
                                                {kirDate ? (
                                                    <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                                                        isKirExpired
                                                            ? 'bg-red-100 text-red-700 border border-red-300'
                                                            : isKirSoon
                                                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                    }`}>
                                                        {isKirExpired
                                                            ? 'KIR Kedaluwarsa'
                                                            : isKirSoon
                                                            ? 'Uji Segera'
                                                            : `Laik s/d ${kirDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}`}
                                                    </span>
                                                ) : (
                                                    <span className="text-[10px] text-slate-400">Belum Terdata</span>
                                                )}
                                            </td>
                                            <td className="px-3.5 py-2.5 text-center">
                                                <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                    bus.status === 'active'
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : bus.status === 'maintenance'
                                                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                                }`}>
                                                    {bus.status === 'active' ? 'Aktif' : bus.status === 'maintenance' ? 'Perawatan KIR' : 'Idle'}
                                                </span>
                                            </td>
                                        <td className="px-3.5 py-2.5 text-right space-x-1.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                            <button
                                                type="button"
                                                onClick={() => onSelectBus?.(bus)}
                                                className="px-2.5 py-1 rounded-md bg-blue-50 hover:bg-[#0C4A9E] text-[#0C4A9E] hover:text-white text-[11px] font-bold transition-colors border border-blue-200/60"
                                            >
                                                Detail
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedBusQr(bus)}
                                                className="px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white text-[11px] font-bold transition-colors border border-emerald-200"
                                                title="Lihat / Cetak Barcode Pembayaran QRIS Unit Bis Ini"
                                            >
                                                QRIS Bus
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => openEditBus(bus)}
                                                className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-[#0C4A9E] hover:text-white text-slate-700 text-[11px] font-bold transition-colors"
                                            >
                                                Edit Roster
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteBus(bus)}
                                                className="px-2 py-1 rounded-md bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-[11px] font-bold transition-colors border border-rose-200"
                                                title="Hapus Armada"
                                            >
                                                Hapus
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                    <Pagination
                        currentPage={busPage}
                        totalItems={operatorBuses.length}
                        pageSize={busPageSize}
                        onPageChange={setBusPage}
                        onPageSizeChange={setBusPageSize}
                        pageSizeOptions={[5, 10, 20]}
                    />
                </div>
            )}

            {/* TAB: KORIDOR */}
            {currentTab === 'koridor' && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div className="p-3.5 sm:p-4 border-b border-slate-100">
                        <h3 className="font-bold text-[#0D1B34] text-sm">Trayek & Koridor Layanan</h3>
                        <p className="text-[10px] text-slate-500 mt-0.5">Daftar trayek resmi yang dilayani oleh armada operator</p>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {routes.map((routeItem) => (
                            <div key={routeItem.id} className="p-3 sm:p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors">
                                <div className="flex items-start gap-2.5">
                                    <span
                                        className="px-2.5 py-1 rounded-lg text-white font-mono font-bold text-xs shadow-xs"
                                        style={{ backgroundColor: routeItem.color_hex || '#0C4A9E' }}
                                    >
                                        {routeItem.code}
                                    </span>
                                    <div>
                                        <h4 className="font-bold text-[#0D1B34] text-xs sm:text-sm">{routeItem.name}</h4>
                                        <p className="text-[10px] text-slate-500">
                                            {routeItem.origin} &harr; {routeItem.destination}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 text-[11px]">
                                    <div>
                                        <span className="text-slate-400 block text-[10px]">Jam Layanan:</span>
                                        <span className="font-bold text-slate-700">{routeItem.operating_hours || '05:00 - 21:00 WIB'}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-400 block text-[10px]">Tarif Flat:</span>
                                        <span className="font-bold text-emerald-600">Rp {Number(routeItem.fare).toLocaleString('id-ID')}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-400 block text-[10px]">Halte:</span>
                                        <span className="font-bold text-slate-700">{routeItem.stops_count || routeItem.stops?.length || 0} Titik</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* TAB: TRANSAKSI HARIAN ARMADA OPERATOR */}
            {currentTab === 'transaksi_harian' && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-3.5 sm:p-4 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="font-bold text-[#0D1B34] text-sm sm:text-base">
                                    Transaksi Harian Armada ({operatorName})
                                </h3>
                                <span className="text-[10px] bg-blue-100 text-[#0C4A9E] font-bold px-2 py-0.5 rounded-full border border-blue-200">
                                    Live Sync
                                </span>
                            </div>
                            <p className="text-[10px] sm:text-xs text-slate-500">
                                Rekapitulasi penjualan tiket dan okupansi penumpang harian pada armada operator
                            </p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <input
                                type="text"
                                placeholder="Cari Tiket / Supir / Bus..."
                                value={operatorTicketSearch}
                                onChange={(e) => setOperatorTicketSearch(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs w-44 sm:w-48 focus:ring-2 focus:ring-blue-500"
                            />
                            <select
                                value={operatorTicketBusFilter}
                                onChange={(e) => setOperatorTicketBusFilter(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-blue-500 bg-white"
                            >
                                <option value="ALL">Semua Armada Bus</option>
                                {operatorBuses.map((b) => (
                                    <option key={b.id} value={b.id}>{b.plate_number}</option>
                                ))}
                            </select>
                            <select
                                value={operatorTicketDateFilter}
                                onChange={(e) => setOperatorTicketDateFilter(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-blue-500 bg-white"
                            >
                                <option value="ALL">Semua Tanggal</option>
                                <option value="TODAY">Hari Ini (Reset 00:00)</option>
                                <option value="YESTERDAY">Kemarin</option>
                            </select>
                        </div>
                    </div>

                    {/* KPI Rekap Transaksi Hari Ini Armada Operator */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white shadow-2xs">
                            <div className="flex items-center justify-between text-xs text-emerald-100 mb-1">
                                <span className="font-medium">Total Transaksi Hari Ini</span>
                                <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-mono font-bold">Hari Ini</span>
                            </div>
                            <div className="text-xl sm:text-2xl font-black font-mono">
                                {todayOperatorTickets.length}
                                <span className="text-xs font-normal text-emerald-100 ml-1">Tiket</span>
                            </div>
                            <span className="text-[10px] text-emerald-100 mt-1 block">
                                Penumpang terlayani di armada operator
                            </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                            <span className="text-xs font-medium text-slate-500 mb-1 block">Pendapatan Tiket Hari Ini</span>
                            <div className="text-xl sm:text-2xl font-black text-emerald-600 font-mono">
                                Rp {todayOperatorRevenue.toLocaleString('id-ID')}
                            </div>
                            <span className="text-[10px] text-slate-400 mt-1 block">
                                Omset masuk via QRIS & E-Money
                            </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                            <span className="text-xs font-medium text-slate-500 mb-1 block">Transaksi QRIS Dinamis</span>
                            <div className="text-xl sm:text-2xl font-bold text-[#0C4A9E]">
                                {todayOperatorQris}
                                <span className="text-xs font-normal text-slate-400 ml-1">Tiket</span>
                            </div>
                            <span className="text-[10px] text-blue-600 font-semibold mt-1 block">
                                Scan pembayaran onboard bus
                            </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                            <span className="text-xs font-medium text-slate-500 mb-1 block">Tap E-Money / Kartu</span>
                            <div className="text-xl sm:text-2xl font-bold text-amber-600">
                                {todayOperatorEmoney}
                                <span className="text-xs font-normal text-slate-400 ml-1">Tap In</span>
                            </div>
                            <span className="text-[10px] text-slate-400 mt-1 block">
                                Pembayaran kartu tap halte & bus
                            </span>
                        </div>
                    </div>

                    {/* Tabel Daftar Transaksi Harian */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                                <tr>
                                    <th className="px-3 py-2">Kode Tiket</th>
                                    <th className="px-3 py-2">Waktu Transaksi</th>
                                    <th className="px-3 py-2">Armada Bus</th>
                                    <th className="px-3 py-2">Penumpang</th>
                                    <th className="px-3 py-2">Koridor / Rute</th>
                                    <th className="px-3 py-2">Metode Bayar</th>
                                    <th className="px-3 py-2 text-right">Tarif</th>
                                    <th className="px-3 py-2 text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {paginatedOperatorTickets.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="px-4 py-8 text-center text-slate-400">
                                            <p className="font-medium text-slate-600">Belum ada transaksi tiket pada armada operator ini hari ini.</p>
                                            <p className="text-xs text-slate-400 mt-1">
                                                Data tiket baru otomatis muncul saat penumpang membeli tiket di armada bus {operatorName}.
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedOperatorTickets.map((t) => (
                                        <tr key={t.id} className="hover:bg-slate-50">
                                            <td className="px-3 py-2 font-mono font-bold text-[#0C4A9E]">{t.ticket_code}</td>
                                            <td className="px-3 py-2 text-slate-500 font-mono">
                                                {t.created_at ? new Date(t.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB' : '-'}
                                            </td>
                                            <td className="px-3 py-2 font-mono font-bold text-slate-800">
                                                {t.bus?.plate_number || '-'}
                                            </td>
                                            <td className="px-3 py-2 font-semibold text-slate-800">{t.user?.name || 'Penumpang Umum'}</td>
                                            <td className="px-3 py-2 font-medium text-slate-700">
                                                {t.route?.code} - {t.route?.name}
                                            </td>
                                            <td className="px-3 py-2">
                                                <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C4A9E] text-[10px] font-bold">
                                                    {t.payment_method || 'QRIS'}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">
                                                Rp {Number(t.fare || 5000).toLocaleString('id-ID')}
                                            </td>
                                            <td className="px-3 py-2 text-center">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                    t.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                                                    t.status === 'in_trip' ? 'bg-blue-100 text-blue-800' :
                                                    t.status === 'used' ? 'bg-slate-100 text-slate-600' :
                                                    'bg-rose-100 text-rose-800'
                                                }`}>
                                                    {t.status === 'active' ? 'Aktif' : t.status === 'in_trip' ? 'Di Perjalanan' : t.status === 'used' ? 'Digunakan' : 'Kedaluwarsa'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {filteredOperatorTickets.length > operatorTicketPageSize && (
                        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                            <span>
                                Menampilkan {((operatorTicketPage - 1) * operatorTicketPageSize) + 1} - {Math.min(operatorTicketPage * operatorTicketPageSize, filteredOperatorTickets.length)} dari {filteredOperatorTickets.length} tiket
                            </span>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setOperatorTicketPage((p) => Math.max(1, p - 1))}
                                    disabled={operatorTicketPage === 1}
                                    className="px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                                >
                                    Sebelumnya
                                </button>
                                <span className="px-2 font-bold text-slate-700">{operatorTicketPage}</span>
                                <button
                                    onClick={() => setOperatorTicketPage((p) => p + 1)}
                                    disabled={operatorTicketPage * operatorTicketPageSize >= filteredOperatorTickets.length}
                                    className="px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                                >
                                    Berikutnya
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* TAB: LAPORAN RITASE & FINANSIAL */}
            {currentTab === 'laporan_ritase' && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-3.5 sm:p-4 space-y-3.5">
                    <div>
                        <h3 className="font-bold text-[#0D1B34] text-sm sm:text-base">Rekapitulasi Ritase Operasional & Klaim BTS</h3>
                        <p className="text-[10px] text-slate-500">
                            Laporan perhitungan biaya operasional kendaraan berdasarkan jarak tempuh (Rupiah per Kilometer)
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white shadow-2xs">
                            <div className="flex items-center justify-between text-xs text-emerald-100 mb-1">
                                <span>Pendapatan Tiket Hari Ini</span>
                                <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-mono font-bold">Reset 00:00</span>
                            </div>
                            <div className="text-xl sm:text-2xl font-black font-mono">
                                Rp {Number(stats?.todayRevenue || 0).toLocaleString('id-ID')}
                            </div>
                            <span className="text-[10px] text-emerald-100 mt-0.5 block">
                                {stats?.todayPassengers || 0} Tiket Terjual Hari Ini
                            </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                            <span className="text-xs font-semibold text-slate-500 mb-1 block">Total Akumulasi Tiket</span>
                            <div className="text-xl sm:text-2xl font-bold text-slate-900">
                                Rp {Number(stats?.totalRevenue || 0).toLocaleString('id-ID')}
                            </div>
                            <span className="text-[10px] text-slate-500 mt-0.5 block">
                                {stats?.totalPassengers || 0} Total Transaksi Tercatat
                            </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                            <span className="text-xs font-semibold text-slate-500 mb-1 block">Total Ritase Hari Ini</span>
                            <div className="text-xl sm:text-2xl font-black text-[#0D1B34] mt-0.5">42 Ritase</div>
                            <span className="text-[10px] text-emerald-600 font-semibold block mt-0.5">Tercapai 100% Target Operasional</span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                            <span className="text-xs font-semibold text-slate-500 mb-1 block">Estimasi Subsidi BTS Kota</span>
                            <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-0.5">Rp 7.688.000</div>
                            <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">Kompensasi Jarak Tempuh Dishub</span>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                                <tr>
                                    <th className="px-3 py-2">Bus</th>
                                    <th className="px-3 py-2">Supir</th>
                                    <th className="px-3 py-2">Trayek</th>
                                    <th className="px-3 py-2 text-center">Ritase</th>
                                    <th className="px-3 py-2 text-center">KM Tempuh</th>
                                    <th className="px-3 py-2 text-right">Klaim BTS</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {paginatedReportBuses.map((bus, idx) => {
                                    const ritase = 6 + (((reportPage - 1) * reportPageSize + idx) % 3);
                                    const km = ritase * 24.5;
                                    const klaim = km * 6200;
                                    return (
                                        <tr key={bus.id} className="hover:bg-slate-50/60">
                                            <td className="px-3 py-2 font-mono font-bold text-[#0D1B34]">{bus.plate_number}</td>
                                            <td className="px-3 py-2 font-semibold">{bus.driver_name || 'Supir ' + (idx + 1)}</td>
                                            <td className="px-3 py-2 text-[#0C4A9E]">{bus.route?.code || 'KOR-01'}</td>
                                            <td className="px-3 py-2 text-center font-bold">{ritase} Rit</td>
                                            <td className="px-3 py-2 text-center font-mono">{km.toFixed(1)} km</td>
                                            <td className="px-3 py-2 text-right font-bold text-emerald-600">
                                                Rp {Math.round(klaim).toLocaleString('id-ID')}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <Pagination
                        currentPage={reportPage}
                        totalItems={operatorBuses.length}
                        pageSize={reportPageSize}
                        onPageChange={setReportPage}
                        onPageSizeChange={setReportPageSize}
                        pageSizeOptions={[5, 10, 20]}
                    />
                </div>
            )}

            {/* TAB: CMS BERITA */}
            {currentTab === 'cms_berita' && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-3.5 sm:p-4 space-y-3">
                    <div>
                        <h3 className="font-bold text-[#0D1B34] text-sm">Siaran Resmi Dinas Perhubungan Kota Bandung</h3>
                        <p className="text-[10px] text-slate-500">Instruksi teknis, rekayasa lalu lintas, dan pengumuman operasional</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {news.map((item) => (
                            <div key={item.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="px-2 py-0.5 rounded font-bold bg-blue-100 text-[#0C4A9E] text-[10px]">
                                        {item.category || 'INFO DISHUB'}
                                    </span>
                                    <span className="text-slate-400 text-[10px]">
                                        {item.created_at ? new Date(item.created_at).toLocaleDateString('id-ID') : 'Hari ini'}
                                    </span>
                                </div>
                                <h4 className="font-bold text-slate-800 text-xs sm:text-sm">{item.title}</h4>
                                <p className="text-[11px] text-slate-600 line-clamp-2">{item.summary || item.content}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* MODAL TAMBAH / EDIT BUS INVENTARIS */}
            {isBusModalOpen && (
                <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
                        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50 to-white">
                            <div>
                                <h3 className="font-bold text-[#0D1B34] text-base">
                                    {editingBus ? 'Edit Data Armada Bus' : 'Daftarkan Armada Bus Baru'}
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">Kelola data fisik dan penugasan supir untuk sistem Lalampah</p>
                            </div>
                            <button
                                onClick={() => setIsBusModalOpen(false)}
                                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-600 border border-slate-200 flex items-center justify-center text-sm font-bold"
                            >
                                &times;
                            </button>
                        </div>

                        <form onSubmit={handleSaveBus} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                    Nomor Pelat Bus (Plat Kuning)
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Contoh: D 7812 AB"
                                    value={busForm.data.plate_number}
                                    onChange={(e) => busForm.setData('plate_number', e.target.value.toUpperCase())}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold focus:ring-2 focus:ring-[#0C4A9E] focus:border-[#0C4A9E]"
                                />
                                {busForm.errors.plate_number && (
                                    <p className="text-xs text-rose-500 mt-1">{busForm.errors.plate_number}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                        Operator
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={busForm.data.operator_name}
                                        onChange={(e) => busForm.setData('operator_name', e.target.value)}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0C4A9E]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                        Nama Supir Bertugas
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Nama Pengemudi"
                                        value={busForm.data.driver_name}
                                        onChange={(e) => busForm.setData('driver_name', e.target.value)}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0C4A9E]"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                        Pilih Supir Terdaftar (Roster Shift)
                                    </label>
                                    <select
                                        value={busForm.data.driver_id || ''}
                                        onChange={(e) => {
                                            const dId = e.target.value;
                                            const selectedD = (driversList || []).find(d => String(d.id) === String(dId));
                                            busForm.setData({
                                                ...busForm.data,
                                                driver_id: dId,
                                                driver_name: selectedD ? selectedD.name : busForm.data.driver_name,
                                            });
                                        }}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0C4A9E]"
                                    >
                                        <option value="">-- Tetapkan dari Akun Supir --</option>
                                        {(driversList || []).map((d) => (
                                            <option key={d.id} value={d.id}>
                                                {d.name} ({d.phone || 'Driver'})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                        Masa Berlaku Uji KIR
                                    </label>
                                    <input
                                        type="date"
                                        value={busForm.data.kir_expiry_date || ''}
                                        onChange={(e) => busForm.setData('kir_expiry_date', e.target.value)}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0C4A9E]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                    Penugasan Trayek Koridor
                                </label>
                                <select
                                    value={busForm.data.transit_route_id}
                                    onChange={(e) => busForm.setData('transit_route_id', e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#0C4A9E]"
                                >
                                    {routes.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.code} - {r.name} ({r.origin} &rarr; {r.destination})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                        Kapasitas Kursi
                                    </label>
                                    <input
                                        type="number"
                                        min="10"
                                        max="100"
                                        value={busForm.data.capacity}
                                        onChange={(e) => busForm.setData('capacity', parseInt(e.target.value) || 40)}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold focus:ring-2 focus:ring-[#0C4A9E]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                        Status Armada
                                    </label>
                                    <select
                                        value={busForm.data.status}
                                        onChange={(e) => busForm.setData('status', e.target.value)}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#0C4A9E]"
                                    >
                                        <option value="active">Aktif Beroperasi</option>
                                        <option value="idle">Standby / Cadangan</option>
                                        <option value="maintenance">Perawatan / Bengkel KIR</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsBusModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={busForm.processing}
                                    className="px-5 py-2.5 rounded-xl bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-bold shadow-md transition-all disabled:opacity-50"
                                >
                                    {busForm.processing ? 'Menyimpan...' : 'Simpan Armada'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 1 BARCODE 1 UNIT BIS (QRIS PEMBAYARAN RESMI ARMADA) */}
            {selectedBusQr && (
                <div
                    onClick={() => setSelectedBusQr(null)}
                    className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl shadow-2xl max-w-sm sm:max-w-md w-full p-5 sm:p-6 border border-slate-200 space-y-4"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                                    Barcode Pembayaran Unit Bis
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedBusQr(null)}
                                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center font-bold text-lg transition-colors cursor-pointer"
                            >
                                &times;
                            </button>
                        </div>

                        {/* Poster Cetak Stiker QRIS */}
                        <div id="print-operator-bus-qris-card" className="border-2 border-slate-800 rounded-2xl p-4 bg-white text-center space-y-3 shadow-md">
                            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                                <div className="text-left">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">DISHUB KOTA BANDUNG</span>
                                    <span className="text-xs font-black text-[#0C4A9E]">LALAMPAH TRANSIT PAY</span>
                                </div>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">1 BIS 1 BARCODE</span>
                            </div>

                            <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200 text-center space-y-1">
                                <p className="text-xs font-bold text-slate-800">{selectedBusQr.operator_name || operatorName}</p>
                                <p className="text-sm font-black font-mono text-[#0C4A9E]">Unit: {selectedBusQr.plate_number}</p>
                                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-900">
                                    <span>{selectedBusQr.route?.origin || 'Pemberangkatan'}</span>
                                    <span className="text-[#0C4A9E] font-black">&rarr;</span>
                                    <span>{selectedBusQr.route?.destination || 'Terminus'}</span>
                                </div>
                                <p className="text-[10px] text-slate-500">
                                    Koridor: {selectedBusQr.route?.code} ({selectedBusQr.route?.name || 'Trayek Bis'})
                                </p>
                            </div>

                            {/* QR Code */}
                            <div className="p-2 bg-white rounded-xl inline-block border border-slate-200 shadow-inner">
                                {(() => {
                                    const { origin: qrOrigin, destination: qrDest } = getRouteEndpoints(selectedBusQr.route);
                                    return (
                                        <img
                                            src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=6&data=${encodeURIComponent(
                                                `LALAMPAH-BUS:${selectedBusQr.id}:${selectedBusQr.plate_number}:${selectedBusQr.route?.code || 'TMB-01'}:${qrOrigin}:${qrDest}:${selectedBusQr.route?.fare || 5000}`
                                            )}`}
                                            alt={`QRIS Unit ${selectedBusQr.plate_number}`}
                                            className="w-48 h-48 mx-auto"
                                        />
                                    );
                                })()}
                            </div>

                            <div className="border-t border-slate-100 pt-2 flex items-center justify-between px-2">
                                <span className="text-xs text-slate-500 font-medium">Tarif Flat Penumpang:</span>
                                <span className="text-lg font-black text-slate-900 font-mono">
                                    Rp {Number(selectedBusQr.route?.fare || 5000).toLocaleString('id-ID')}
                                </span>
                            </div>

                            <p className="text-[10px] text-slate-400">
                                Arahkan kamera aplikasi Lalampah ke barcode di atas untuk pembayaran tiket otomatis armada ini
                            </p>
                        </div>

                        {/* Tombol Cetak & Tutup */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => {
                                    const printContent = document.getElementById('print-operator-bus-qris-card');
                                    const win = window.open('', '', 'width=600,height=700');
                                    win.document.write('<html><head><title>Stiker QRIS Unit Bis - ' + selectedBusQr.plate_number + '</title>');
                                    win.document.write('<style>body{font-family:sans-serif;display:flex;justify-content:center;align-items:center;padding:20px;text-align:center;} .box{border:2px solid #000;padding:20px;border-radius:15px;max-width:350px;}</style></head><body>');
                                    win.document.write('<div class="box">' + printContent.innerHTML + '</div>');
                                    win.document.write('</body></html>');
                                    win.document.close();
                                    win.focus();
                                    setTimeout(() => { win.print(); win.close(); }, 500);
                                }}
                                className="py-2.5 rounded-xl bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-bold transition-colors shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                                </svg>
                                Cetak Stiker Bis
                            </button>

                            <button
                                type="button"
                                onClick={() => setSelectedBusQr(null)}
                                className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmModal
                show={confirmState.show}
                title={confirmState.title}
                message={confirmState.message}
                confirmLabel="Ya, Hapus"
                variant="danger"
                onConfirm={confirmState.onConfirm}
                onCancel={() => setConfirmState((prev) => ({ ...prev, show: false }))}
            />
        </div>
    );
}

