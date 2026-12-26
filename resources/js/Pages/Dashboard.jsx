import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePage } from '@inertiajs/react';
import { useState, useEffect, useRef } from 'react';

// PRD Enterprise Role Panels
import SuperadminPanel from '@/Components/RolePanels/SuperadminPanel';
import OperatorPanel from '@/Components/RolePanels/OperatorPanel';
import PetugasPanel from '@/Components/RolePanels/PetugasPanel';
import PengemudiPanel from '@/Components/RolePanels/PengemudiPanel';
import PenumpangPanel from '@/Components/RolePanels/PenumpangPanel';

export default function Dashboard({
    stats,
    routes = [],
    buses = [],
    stops = [],
    tickets = [],
    news = [],
    userTickets = [],
    driverBus = null,
    usersList = [],
    driversList = [],
    campaigns = [],
    verifyResult = null,
    flashMessage = null,
}) {
    const user = usePage()?.props?.auth?.user || null;
    const [simulatedRole, setSimulatedRole] = useState(null);
    const role = simulatedRole || user?.role || 'penumpang';

    const roleAllowedTabs = {
        superadmin: ['overview', 'armada', 'koridor', 'halte', 'audit_tiket', 'transaksi_harian', 'cms_berita', 'users'],
        operator: ['overview', 'armada', 'manajemen_bus', 'koridor', 'transaksi_harian', 'laporan_ritase', 'cms_berita'],
        petugas: ['scanner', 'catat_penumpang', 'laporan_shift', 'transaksi_harian', 'armada', 'koridor'],
        pengemudi: ['driver_cockpit', 'riwayat_tarikan', 'transaksi_harian', 'qris_display', 'panic_sos', 'armada', 'cms_berita'],
        penumpang: ['scan_bus', 'tiket_aktif', 'beli_tiket', 'riwayat_tiket', 'peta_transit', 'koridor', 'cms_berita'],
    };

    // Set initial tab based on role
    const getDefaultTab = (r = role) => {
        if (r === 'petugas') return 'scanner';
        if (r === 'pengemudi') return 'driver_cockpit';
        if (r === 'penumpang') return 'tiket_aktif';
        return 'overview';
    };

    const [activeTab, setActiveTab] = useState(getDefaultTab());
    const [flash, setFlash] = useState(flashMessage);
    useEffect(() => { setFlash(flashMessage); }, [flashMessage]);

    // Live Reactive State for Sub-Second AJAX Telemetry
    const [liveBuses, setLiveBuses] = useState(buses);
    const [liveStats, setLiveStats] = useState(stats);
    const [liveTickets, setLiveTickets] = useState(tickets);

    // Sync state when page props are rehydrated
    useEffect(() => { setLiveBuses(buses); }, [buses]);
    useEffect(() => { setLiveStats(stats); }, [stats]);
    useEffect(() => { setLiveTickets(tickets); }, [tickets]);

    // Real-Time Telematics & Passenger Sync State
    const [isLiveEnabled, setIsLiveEnabled] = useState(true);
    const [lastSyncTime, setLastSyncTime] = useState(new Date());
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [activeSosBuses, setActiveSosBuses] = useState([]);
    const lastKnownTicketIdRef = useRef(tickets?.[0]?.id || null);
    const isFirstSyncRef = useRef(true);
    const roleRef = useRef(role);
    const lastSosIdsRef = useRef(new Set());
    useEffect(() => { roleRef.current = role; }, [role]);

    // Selected items for modal inspectors
    const [selectedBus, setSelectedBus] = useState(null);
    const [selectedRoute, setSelectedRoute] = useState(null);

    // Fast Asynchronous AJAX Polling (Pure JSON Payload <2KB)
    const triggerAjaxSync = async (manual = false) => {
        if (manual) setIsRefreshing(true);
        try {
            const res = await fetch('/web/telemetry/live', {
                headers: {
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            if (res.ok) {
                const data = await res.json();
                if (data.buses) setLiveBuses(data.buses);
                if (data.stats) setLiveStats(data.stats);

                // Deteksi real-time bila ada tiket baru masuk (Tap E-Money, Scan QRIS, atau Barcode Bus)
                if (data.latestTickets && data.latestTickets.length > 0) {
                    const newest = data.latestTickets[0];
                    const isNewTransaction = !isFirstSyncRef.current && (
                        lastKnownTicketIdRef.current === null || newest.id !== lastKnownTicketIdRef.current
                    );

                    lastKnownTicketIdRef.current = newest.id;
                    isFirstSyncRef.current = false;

                    if (isNewTransaction) {
                        const currentRole = roleRef.current;
                        const isOperationalRole = ['superadmin', 'operator', 'petugas', 'pengemudi'].includes(currentRole);

                        if (isOperationalRole) {
                            const busPlate = newest.bus?.plate_number || 'Armada Bus';
                            const method = newest.payment_method || 'QRIS / Tap';
                            const fareText = Number(newest.fare || 0) === 0 ? 'Bebas Biaya (Transit 2 Jam)' : `Rp ${Number(newest.fare).toLocaleString('id-ID')}`;

                            const isDriverRole = (currentRole === 'pengemudi');
                            const toastTitle = isDriverRole ? 'Pembayaran Berhasil Diterima' : 'Penumpang Baru Terlayani';
                            const toastMessage = isDriverRole
                                ? `+1 Penumpang membayar tiket via ${method} (${fareText}) di armada ${busPlate}. Muatan kabin bertambah.`
                                : `+1 Penumpang di armada ${busPlate} via ${method} (${fareText}).`;

                            window.dispatchEvent(new CustomEvent('lalampah:toast', {
                                detail: {
                                    id: 'tx-' + newest.id + '-' + Date.now(),
                                    type: 'success',
                                    title: toastTitle,
                                    message: toastMessage,
                                    duration: 6000,
                                    timestamp: new Date(),
                                }
                            }));

                            window.dispatchEvent(new CustomEvent('lalampah:notification', {
                                detail: {
                                    roles: ['superadmin', 'operator', 'petugas', 'pengemudi'],
                                    type: Number(newest.fare || 0) === 0 ? 'transit_valid' : 'tap_in',
                                    title: isDriverRole ? `Pembayaran Masuk (${busPlate})` : (Number(newest.fare || 0) === 0 ? 'Transit 2 Jam Sah' : 'Transaksi Penumpang Masuk'),
                                    message: `Tiket #${newest.ticket_code} aktif di ${busPlate} via ${method}.`,
                                }
                            }));
                        }
                    } else if (isFirstSyncRef.current) {
                        isFirstSyncRef.current = false;
                    }
                    setLiveTickets(data.latestTickets);
                } else {
                    isFirstSyncRef.current = false;
                }

                if (data.active_sos_buses) {
                    setActiveSosBuses(data.active_sos_buses);
                    const currentSosIds = new Set(data.active_sos_buses.map((b) => b.id));
                    const currentRole = roleRef.current;
                    if (['superadmin', 'operator'].includes(currentRole)) {
                        data.active_sos_buses.forEach((sosBus) => {
                            if (!lastSosIdsRef.current.has(sosBus.id)) {
                                window.dispatchEvent(new CustomEvent('lalampah:toast', {
                                    detail: {
                                        id: 'sos-' + sosBus.id + '-' + Date.now(),
                                        type: 'error',
                                        title: `DARURAT PANIC SOS (${sosBus.plate_number})`,
                                        message: `Pengemudi ${sosBus.driver_name || 'Armada'} mengaktifkan sinyal SOS! Segera tindak lanjuti.`,
                                        duration: 8000,
                                        timestamp: new Date(),
                                    }
                                }));
                                window.dispatchEvent(new CustomEvent('lalampah:notification', {
                                    detail: {
                                        roles: ['superadmin', 'operator'],
                                        type: 'sos',
                                        title: `Sinyal Panic SOS: ${sosBus.plate_number}`,
                                        message: `Pengemudi ${sosBus.driver_name || 'Armada'} membutuhkan bantuan darurat di jalur.`,
                                    }
                                }));
                            }
                        });
                    }
                    lastSosIdsRef.current = currentSosIds;
                }
                setLastSyncTime(new Date());
            }
        } catch (err) {
            console.error('AJAX Telemetry Sync Error:', err);
        } finally {
            if (manual) setIsRefreshing(false);
        }
    };

    // Auto-sync polling every 3 seconds when browser tab is active
    useEffect(() => {
        if (!isLiveEnabled) return;

        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                triggerAjaxSync(false);
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [isLiveEnabled]);

    // Sync with URL Hash and validate allowed tabs per role
    useEffect(() => {
        const handleHash = () => {
            const rawHash = window.location.hash.replace('#', '');
            const allowed = roleAllowedTabs[role] || [];
            if (rawHash && allowed.includes(rawHash)) {
                setActiveTab(rawHash);
            } else {
                const def = getDefaultTab(role);
                setActiveTab(def);
            }
        };

        handleHash();
        window.addEventListener('hashchange', handleHash);
        return () => window.removeEventListener('hashchange', handleHash);
    }, [role]);

    const handleSwitchRole = (newRole) => {
        setSimulatedRole(newRole);
        const def = getDefaultTab(newRole);
        setActiveTab(def);
        window.location.hash = def;
    };

    const roleBadges = {
        superadmin: { label: 'Dishub Bandung (Admin)', bg: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
        operator: { label: 'Operator DAMRI', bg: 'bg-blue-50 text-[#0C4A9E] border-blue-200' },
        petugas: { label: 'Petugas Halte', bg: 'bg-amber-50 text-amber-800 border-amber-200' },
        pengemudi: { label: 'Pengemudi Bus', bg: 'bg-purple-50 text-purple-800 border-purple-200' },
        penumpang: { label: 'Penumpang Komuter', bg: 'bg-slate-100 text-slate-700 border-slate-200' },
    };

    const currentBadge = roleBadges[role] || roleBadges.penumpang;

    // Dynamic Page & Browser Tab Title per Active Menu
    const tabTitles = {
        // Superadmin
        overview: role === 'operator' ? 'Kinerja Layanan & BTS' : 'Ringkasan Eksekutif Kota',
        armada: role === 'operator' 
            ? 'Fleet Radar Armada' 
            : role === 'petugas' 
            ? 'Armada Menuju Halte' 
            : role === 'pengemudi' 
            ? 'Peta Telematika & Halte' 
            : 'Monitoring Seluruh Armada',
        koridor: role === 'superadmin' 
            ? 'Manajemen Koridor (GIS)' 
            : role === 'operator' 
            ? 'Koridor Trayek Operator' 
            : role === 'petugas' 
            ? 'Jalur Koridor Melintas' 
            : 'Koridor & Tarif Transit',
        halte: 'Editor Titik Halte (GIS)',
        audit_tiket: 'Transaksi Harian & Audit Forensik Tiket',
        transaksi_harian: role === 'operator' ? 'Transaksi Harian Armada' : role === 'petugas' ? 'Transaksi & Validasi Harian' : 'Transaksi Harian Kota',
        cms_berita: role === 'pengemudi' 
            ? 'Warta & Rekayasa Arus' 
            : role === 'penumpang' 
            ? 'Warta & Kebijakan Dishub' 
            : role === 'operator' 
            ? 'Informasi Resmi Dishub' 
            : 'CMS Siaran Darurat Kota',
        users: 'Manajemen Akun Pengguna',

        // Operator
        manajemen_bus: 'Inventaris Bus & Supir',
        laporan_ritase: 'Rekapitulasi Ritase & Finansial',

        // Petugas
        scanner: 'Scanner Tiket QRIS',
        catat_penumpang: 'Catat Penumpang Khusus',
        laporan_shift: 'Transaksi & Validasi Harian Halte',

        // Pengemudi
        driver_cockpit: 'Cockpit Dinas Pengemudi',
        qris_display: 'Layar QRIS Penumpang',
        riwayat_tarikan: 'Transaksi Harian Bus Saya',
        panic_sos: 'Protokol Darurat SOS',

        // Penumpang
        scan_bus: 'Scan Barcode Pembayaran di Bus',
        tiket_aktif: 'Tiket Digital Aktif',
        beli_tiket: 'Beli Tiket QRIS Instan',
        riwayat_tiket: 'Riwayat Perjalanan',
        peta_transit: 'Peta Live Posisi Bus',
    };

    const currentTabTitle = tabTitles[activeTab] || currentBadge.label;

    // Direct Browser Tab Title Sync
    useEffect(() => {
        document.title = `${currentTabTitle} | Lalampah`;
    }, [currentTabTitle]);

    return (
        <AuthenticatedLayout
            role={role}
            currentTab={activeTab}
            onTabChange={(tab) => {
                setActiveTab(tab);
                window.location.hash = tab;
            }}
            user={simulatedRole ? { ...user, role: simulatedRole } : user}
            header={
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span className="text-[11px] font-semibold text-slate-600">
                                Lalampah Dishub Bandung
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="text-[11px] text-slate-500 font-medium">
                                {currentBadge.label}
                            </span>
                        </div>
                        <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-0.5">
                            {currentTabTitle}
                        </h1>
                        <p className="text-xs text-slate-500">
                            Sistem Monitoring Angkutan Perkotaan (TMB, TMP, DAMRI)
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Real-Time Live Sync Status Pill */}
                        <button
                            type="button"
                            onClick={() => setIsLiveEnabled(!isLiveEnabled)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                                isLiveEnabled
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                            title={isLiveEnabled ? 'Pembaruan otomatis aktif (klik untuk jeda)' : 'Pembaruan otomatis dijeda (klik untuk aktifkan)'}
                        >
                            <span className={`w-2 h-2 rounded-full ${isLiveEnabled ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                            <span>{isLiveEnabled ? 'Pembaruan Aktif' : 'Dijeda'}</span>
                        </button>

                        {/* Manual Quick Sync Trigger */}
                        <button
                            type="button"
                            onClick={() => triggerAjaxSync(true)}
                            disabled={isRefreshing}
                            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                            title="Segarkan data terbaru"
                        >
                            <svg className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            <span className="hidden sm:inline">Segarkan</span>
                        </button>
                    </div>
                </div>
            }
        >
            <Head title={currentTabTitle} />

            <div className="w-full space-y-3 min-w-0">
                {/* ROLE SWITCHER / SIMULATOR TOOLBAR (Hanya Ditampilkan di Beranda / Overview) */}
                {(activeTab === 'overview' || activeTab === getDefaultTab(role)) && (
                    <div className="bg-white border border-slate-200/80 rounded-xl p-2.5 sm:p-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5 shadow-2xs">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                                Akses Peran Sistem (RBAC):
                            </span>
                            <span className={`px-2 py-0.5 rounded-md text-xs font-bold border ${currentBadge.bg}`}>
                                {currentBadge.label}
                            </span>
                            {simulatedRole && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300">
                                    ⚡ Mode Simulasi Aktif
                                </span>
                            )}
                            {simulatedRole && (
                                <button
                                    type="button"
                                    onClick={() => handleSwitchRole(user?.role || 'superadmin')}
                                    className="text-[11px] font-bold text-rose-600 hover:text-rose-800 underline cursor-pointer"
                                >
                                    (Kembalikan ke Akun Asli)
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] text-slate-400 font-medium hidden lg:inline">Beralih Tampilan:</span>
                            {[
                                { id: 'superadmin', label: '👑 Dishub' },
                                { id: 'operator', label: '🏢 DAMRI' },
                                { id: 'petugas', label: '🎫 Petugas' },
                                { id: 'pengemudi', label: '🚌 Pengemudi' },
                                { id: 'penumpang', label: '👤 Penumpang' },
                            ].map((r) => (
                                <button
                                    key={r.id}
                                    type="button"
                                    onClick={() => handleSwitchRole(r.id)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        role === r.id
                                            ? 'bg-[#0C4A9E] text-white shadow-xs ring-2 ring-[#0C4A9E]/30'
                                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                    }`}
                                    title={`Buka Tampilan ${r.label}`}
                                >
                                    {r.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
                {/* GLOBAL FLASH MESSAGE NOTIFICATION */}
                {flash && (
                    <div className={`px-4 py-3 rounded-lg border flex items-center justify-between shadow-2xs transition-all ${
                        (flash.type === 'error' || flash.status === 'error')
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    }`}>
                        <div className="flex items-center gap-2.5">
                            {(flash.type === 'error' || flash.status === 'error') ? (
                                <svg className="w-4 h-4 text-rose-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            ) : (
                                <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            )}
                            <span className="text-xs font-semibold">
                                {typeof flash === 'string' ? flash : (flash.text || flash.message || 'Pemberitahuan')}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setFlash(null)}
                            className="text-slate-400 hover:text-slate-600 ml-3 text-sm font-bold cursor-pointer"
                        >
                            &times;
                        </button>
                    </div>
                )}

                {/* ROLE DISPATCHER WITH REAL-TIME AJAX REACTIVE STATE */}
                {role === 'superadmin' && (
                    <SuperadminPanel
                        stats={liveStats}
                        routes={routes}
                        buses={liveBuses}
                        stops={stops}
                        tickets={liveTickets}
                        news={news}
                        usersList={usersList}
                        driversList={driversList}
                        campaigns={campaigns}
                        activeSosBuses={activeSosBuses}
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                        onSelectBus={setSelectedBus}
                        onSelectRoute={setSelectedRoute}
                    />
                )}

                {role === 'operator' && (
                    <OperatorPanel
                        stats={liveStats}
                        buses={liveBuses}
                        routes={routes}
                        stops={stops}
                        tickets={liveTickets}
                        news={news}
                        driversList={driversList}
                        campaigns={campaigns}
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                        onSelectBus={setSelectedBus}
                        onSelectRoute={setSelectedRoute}
                    />
                )}

                {role === 'petugas' && (
                    <PetugasPanel
                        user={user}
                        stats={liveStats}
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                        verifyResult={verifyResult}
                        tickets={liveTickets}
                        buses={liveBuses}
                        routes={routes}
                        stops={stops}
                        news={news}
                        onSelectBus={setSelectedBus}
                    />
                )}

                {role === 'pengemudi' && (
                    <PengemudiPanel
                        user={user}
                        stats={liveStats}
                        tickets={liveTickets}
                        driverBus={
                            liveBuses.find(b => (b.driver_id && user?.id && b.driver_id === user.id) || (user?.name && b.driver_name?.toLowerCase() === user.name.toLowerCase()))
                            || driverBus
                            || null
                        }
                        buses={liveBuses}
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                        routes={routes}
                        stops={stops}
                        news={news}
                        onSelectBus={setSelectedBus}
                    />
                )}

                {role === 'penumpang' && (
                    <PenumpangPanel
                        userTickets={userTickets}
                        routes={routes}
                        buses={liveBuses}
                        stops={stops}
                        news={news}
                        campaigns={campaigns}
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                        onSelectBus={setSelectedBus}
                    />
                )}
            </div>

            {/* MODAL: DETAIL BUS (BRIGHT WHITE INSPECTOR) */}
            {selectedBus && (
                <div
                    onClick={() => setSelectedBus(null)}
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-xl border border-slate-200 space-y-4"
                    >
                        <div className="flex items-start justify-between border-b border-slate-100 pb-3.5">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-slate-100 text-[#0C4A9E] flex items-center justify-center shrink-0 border border-slate-200">
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7h8m-8 4h8m-9 8v1a1 1 0 001 1h1a1 1 0 001-1v-1h8v1a1 1 0 001 1h1a1 1 0 001-1v-1a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v11a2 2 0 002 2z" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                                            {selectedBus.operator_name || 'Operator Armada'}
                                        </span>
                                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                            selectedBus.status === 'active'
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                : selectedBus.status === 'maintenance'
                                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                                        }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${selectedBus.status === 'active' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                                            {selectedBus.status === 'active' ? 'Beroperasi' : selectedBus.status === 'maintenance' ? 'Perawatan' : 'Tidak Aktif'}
                                        </span>
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-900 font-mono mt-0.5">
                                        {selectedBus.plate_number}
                                    </h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedBus(null)}
                                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center font-bold text-lg transition-colors"
                                title="Tutup modal"
                            >
                                &times;
                            </button>
                        </div>

                        {/* Pengemudi & Koridor Quick Cards */}
                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Pengemudi Bertugas</p>
                                <p className="font-semibold text-slate-900 text-sm mt-1 flex items-center gap-1.5 truncate">
                                    <svg className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                    </svg>
                                    <span className="truncate">{selectedBus.driver_name || 'Belum Terjadwal'}</span>
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Trayek Koridor</p>
                                <p className="font-semibold text-[#0C4A9E] text-sm mt-1 flex items-center gap-1.5 truncate">
                                    <span className="px-1.5 py-0.2 rounded bg-blue-100 text-[#0C4A9E] font-mono text-xs font-bold shrink-0">
                                        {selectedBus.route?.code || 'KOR'}
                                    </span>
                                    <span className="truncate text-slate-800">{selectedBus.route?.name || 'Rute Kota'}</span>
                                </p>
                            </div>
                        </div>

                        {/* Kapasitas & Beban Muatan */}
                        {(() => {
                            const current = selectedBus.current_passengers || 0;
                            const cap = selectedBus.capacity || 40;
                            const pct = Math.min(100, Math.round((current / cap) * 100));
                            const colorClass = pct > 85 ? 'bg-rose-500' : pct > 65 ? 'bg-amber-500' : 'bg-[#1EA75A]';
                            const badgeColorClass = pct > 85 ? 'text-rose-700 bg-rose-50 border-rose-200' : pct > 65 ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-emerald-700 bg-emerald-50 border-emerald-200';
                            return (
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                                    <div className="flex justify-between items-center text-xs">
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-semibold text-slate-800">Okupansi Kursi</span>
                                            <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${badgeColorClass}`}>
                                                {pct}%
                                            </span>
                                        </div>
                                        <span className="font-mono font-bold text-slate-900 text-sm">
                                            {current} <span className="text-xs font-normal text-slate-500">/ {cap} Kursi</span>
                                        </span>
                                    </div>
                                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                                        <div
                                            className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Rincian Telematika & GPS */}
                        <div className="space-y-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                                <span className="text-slate-500">Rute Layanan:</span>
                                <span className="font-semibold text-slate-800 text-right">
                                    {selectedBus.route?.origin || 'Terminal'} &rarr; {selectedBus.route?.destination || 'Pusat Kota'}
                                </span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                                <span className="text-slate-500">Koordinat GPS:</span>
                                <span className="font-mono font-semibold text-slate-800 flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                                    {selectedBus.current_lat}, {selectedBus.current_lng}
                                </span>
                            </div>
                            <div className="flex justify-between items-center py-1">
                                <span className="text-slate-500">Status Perangkat:</span>
                                <span className="font-medium text-emerald-700 flex items-center gap-1">
                                    <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    Terhubung Online
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                            {selectedBus.current_lat && selectedBus.current_lng && (
                                <a
                                    href={`https://www.google.com/maps?q=${selectedBus.current_lat},${selectedBus.current_lng}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex-1 py-2 px-3 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold text-center border border-slate-200 transition-colors inline-flex items-center justify-center gap-1.5 shadow-2xs"
                                >
                                    <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                    Lihat di Google Maps
                                </a>
                            )}
                            <button
                                type="button"
                                onClick={() => setSelectedBus(null)}
                                className="flex-1 py-2 px-3 rounded-lg bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-semibold text-center transition-colors shadow-2xs"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL: DETAIL KORIDOR RUTE */}
            {selectedRoute && (
                <div
                    onClick={() => setSelectedRoute(null)}
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto"
                    >
                        <div className="flex items-start justify-between border-b border-slate-100 pb-3.5">
                            <div className="flex items-center gap-3">
                                <span
                                    className="px-2.5 py-1 rounded-lg text-white font-mono font-bold text-xs"
                                    style={{ backgroundColor: selectedRoute.color_hex || '#0C4A9E' }}
                                >
                                    {selectedRoute.code}
                                </span>
                                <div>
                                    <h3 className="text-base font-bold text-slate-900">{selectedRoute.name}</h3>
                                    <p className="text-xs text-slate-500">{selectedRoute.origin} &rarr; {selectedRoute.destination}</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedRoute(null)}
                                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center font-bold text-lg transition-colors"
                            >
                                &times;
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                <p className="text-slate-500 font-medium">Tarif Flat</p>
                                <p className="font-bold text-slate-900 text-sm mt-0.5">Rp {Number(selectedRoute.fare).toLocaleString('id-ID')}</p>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                <p className="text-slate-500 font-medium">Jam Operasional</p>
                                <p className="font-semibold text-slate-900 mt-0.5">{selectedRoute.operating_hours}</p>
                            </div>
                        </div>

                        <div>
                            <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                                Urutan Halte yang Dilalui:
                            </h4>
                            <div className="space-y-2 border-l-2 border-slate-200 pl-4 py-1 ml-2">
                                {selectedRoute.stops && selectedRoute.stops.map((st, i) => (
                                    <div key={st.id || i} className="relative text-xs">
                                        <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-[#0C4A9E] border-2 border-white" />
                                        <p className="font-medium text-slate-900">{st.name}</p>
                                        <p className="text-[10px] text-slate-400">Halte #{st.sequence_order || i + 1}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setSelectedRoute(null)}
                            className="w-full py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition-colors"
                        >
                            Tutup
                        </button>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
