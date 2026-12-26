import React, { useState, useEffect } from 'react';
import RealTimeTransitMap from '@/Components/RealTimeTransitMap';
import ServicePerformanceCharts from '@/Components/ServicePerformanceCharts';
import LocationPickerMap from '@/Components/LocationPickerMap';
import Pagination from '@/Components/Pagination';
import ConfirmModal from '@/Components/ConfirmModal';
import { triggerToast } from '@/Components/ToastContainer';
import { getRouteEndpoints } from '@/Utils/busUtils';
import { useForm, router } from '@inertiajs/react';

export default function SuperadminPanel({
    stats,
    routes = [],
    buses = [],
    stops = [],
    tickets = [],
    news = [],
    usersList = [],
    driversList = [],
    campaigns = [],
    activeSosBuses = [],
    activeTab,
    setActiveTab,
    onSelectBus,
    onSelectRoute,
}) {
    const allowedTabs = ['overview', 'armada', 'koridor', 'halte', 'audit_tiket', 'transaksi_harian', 'cms_berita', 'users'];
    const currentTab = allowedTabs.includes(activeTab) ? activeTab : 'overview';

    // Pagination states
    const [selectedBusQr, setSelectedBusQr] = useState(null);
    const [busPage, setBusPage] = useState(1);
    const [busPageSize, setBusPageSize] = useState(5);

    const [routePage, setRoutePage] = useState(1);
    const [routePageSize, setRoutePageSize] = useState(5);

    const [stopPage, setStopPage] = useState(1);
    const [stopPageSize, setStopPageSize] = useState(5);

    const [ticketPage, setTicketPage] = useState(1);
    const [ticketPageSize, setTicketPageSize] = useState(5);

    const [userPage, setUserPage] = useState(1);
    const [userPageSize, setUserPageSize] = useState(5);

    // Ticket filtering and date reset states
    const [ticketDateFilter, setTicketDateFilter] = useState('ALL'); // 'ALL', 'TODAY', 'YESTERDAY'
    const [ticketSearch, setTicketSearch] = useState('');

    const safeTickets = Array.isArray(tickets) ? tickets : [];
    const filteredTickets = safeTickets.filter((t) => {
        if (!t) return false;
        const tDate = t.created_at ? new Date(t.created_at) : new Date();
        const today = new Date();
        const isToday = tDate.toDateString() === today.toDateString();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const isYesterday = tDate.toDateString() === yesterday.toDateString();

        if (ticketDateFilter === 'TODAY' && !isToday) return false;
        if (ticketDateFilter === 'YESTERDAY' && !isYesterday) return false;

        if (ticketSearch.trim()) {
            const q = ticketSearch.toLowerCase();
            const codeMatch = t.ticket_code?.toLowerCase().includes(q);
            const userMatch = t.user?.name?.toLowerCase().includes(q);
            const routeMatch = t.route?.name?.toLowerCase().includes(q) || t.route?.code?.toLowerCase().includes(q);
            const methodMatch = t.payment_method?.toLowerCase().includes(q);
            const busMatch = t.bus?.plate_number?.toLowerCase().includes(q);
            return codeMatch || userMatch || routeMatch || methodMatch || busMatch;
        }

        return true;
    });

    // Paginated slices
    const paginatedBuses = (Array.isArray(buses) ? buses : []).slice((busPage - 1) * busPageSize, busPage * busPageSize);
    const paginatedRoutes = (Array.isArray(routes) ? routes : []).slice((routePage - 1) * routePageSize, routePage * routePageSize);
    const paginatedStops = (Array.isArray(stops) ? stops : []).slice((stopPage - 1) * stopPageSize, stopPage * stopPageSize);
    const paginatedTickets = filteredTickets.slice((ticketPage - 1) * ticketPageSize, ticketPage * ticketPageSize);
    const paginatedUsers = (Array.isArray(usersList) ? usersList : []).slice((userPage - 1) * userPageSize, userPage * userPageSize);

    // 1. CORRIDOR MODAL STATE
    const [isRouteModalOpen, setIsRouteModalOpen] = useState(false);
    const [editingRoute, setEditingRoute] = useState(null);

    const routeForm = useForm({
        id: null,
        code: '',
        name: '',
        origin: '',
        destination: '',
        fare: 5000,
        color_hex: '#0C4A9E',
        operating_hours: '05:30 - 21:00 WIB',
        service_type: 'BRT Utama',
        is_active: true,
    });

    const openCreateRoute = () => {
        routeForm.setData({
            id: null,
            code: '',
            name: '',
            origin: '',
            destination: '',
            fare: 5000,
            color_hex: '#0C4A9E',
            operating_hours: '05:30 - 21:00 WIB',
            service_type: 'BRT Utama',
            is_active: true,
        });
        setEditingRoute(null);
        setIsRouteModalOpen(true);
    };

    const openEditRoute = (r) => {
        routeForm.setData({
            id: r.id,
            code: r.code,
            name: r.name,
            origin: r.origin || '',
            destination: r.destination || '',
            fare: r.fare,
            color_hex: r.color_hex || '#0C4A9E',
            operating_hours: r.operating_hours || '05:30 - 21:00 WIB',
            service_type: r.service_type || 'BRT Utama',
            is_active: r.is_active ?? true,
        });
        setEditingRoute(r);
        setIsRouteModalOpen(true);
    };

    const handleSaveRoute = (e) => {
        e.preventDefault();
        routeForm.post(route('web.superadmin.route'), {
            preserveScroll: true,
            onSuccess: () => {
                setIsRouteModalOpen(false);
                routeForm.reset();
            },
        });
    };

    const [confirmState, setConfirmState] = useState({ show: false, title: '', message: '', onConfirm: null });

    const handleDeleteRoute = (r) => {
        setConfirmState({
            show: true,
            title: 'Hapus Koridor Transit',
            message: `Yakin ingin menghapus koridor ${r.code} - ${r.name}?\nSeluruh halte dan jadwal armada di rute ini akan ikut dinonaktifkan.`,
            onConfirm: () => {
                setConfirmState((prev) => ({ ...prev, show: false }));
                router.delete(route('web.superadmin.route.delete', r.id), {
                    preserveScroll: true,
                });
            },
        });
    };

    // 2. BUS STOP GIS MODAL STATE
    const [isStopModalOpen, setIsStopModalOpen] = useState(false);
    const [editingStop, setEditingStop] = useState(null);

    const stopForm = useForm({
        id: null,
        name: '',
        transit_route_id: routes[0]?.id || '',
        lat: -6.9175,
        lng: 107.6191,
        coordinate: '-6.917500, 107.619100',
        sequence_order: 1,
        is_transfer_point: false,
    });

    const openCreateStop = () => {
        stopForm.setData({
            id: null,
            name: '',
            transit_route_id: routes[0]?.id || '',
            lat: -6.9175,
            lng: 107.6191,
            coordinate: '-6.917500, 107.619100',
            sequence_order: (stops.length || 0) + 1,
            is_transfer_point: false,
        });
        setEditingStop(null);
        setIsStopModalOpen(true);
    };

    const openEditStop = (s) => {
        const sLat = Number(s.latitude ?? s.lat ?? -6.9175);
        const sLng = Number(s.longitude ?? s.lng ?? 107.6191);
        stopForm.setData({
            id: s.id,
            name: s.name,
            transit_route_id: s.transit_route_id,
            lat: sLat,
            lng: sLng,
            coordinate: `${sLat.toFixed(6)}, ${sLng.toFixed(6)}`,
            sequence_order: s.sequence_order,
            is_transfer_point: s.is_transfer_point || false,
        });
        setEditingStop(s);
        setIsStopModalOpen(true);
    };

    const handleStopCoordFromMap = (newLat, newLng) => {
        stopForm.setData((prev) => ({
            ...prev,
            lat: newLat,
            lng: newLng,
            coordinate: `${newLat.toFixed(6)}, ${newLng.toFixed(6)}`,
        }));
    };

    const handleStopCoordTextChange = (text) => {
        stopForm.setData('coordinate', text);
        const parts = text.split(/[\s,]+/).filter(Boolean);
        if (parts.length >= 2) {
            const parsedLat = parseFloat(parts[0]);
            const parsedLng = parseFloat(parts[1]);
            if (!isNaN(parsedLat) && !isNaN(parsedLng) && Math.abs(parsedLat) <= 90 && Math.abs(parsedLng) <= 180) {
                stopForm.setData((prev) => ({
                    ...prev,
                    coordinate: text,
                    lat: parsedLat,
                    lng: parsedLng,
                }));
            }
        }
    };

    const handleGetGpsCurrentLocation = () => {
        if (!navigator.geolocation) {
            triggerToast({
                type: 'warning',
                title: 'Geolocation Tidak Tersedia',
                message: 'Browser ini tidak mendukung pengambilan lokasi GPS otomatis.',
            });
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const curLat = parseFloat(pos.coords.latitude.toFixed(6));
                const curLng = parseFloat(pos.coords.longitude.toFixed(6));
                handleStopCoordFromMap(curLat, curLng);
            },
            (err) => {
                triggerToast({
                    type: 'error',
                    title: 'Gagal Mengambil Lokasi GPS',
                    message: err.message || 'Pastikan izin lokasi browser aktif.',
                });
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleSaveStop = (e) => {
        e.preventDefault();
        stopForm.post(route('web.superadmin.stop'), {
            preserveScroll: true,
            onSuccess: () => {
                setIsStopModalOpen(false);
                stopForm.reset();
            },
        });
    };

    const handleDeleteStop = (s) => {
        setConfirmState({
            show: true,
            title: 'Hapus Titik Halte GIS',
            message: `Hapus titik halte ${s.name} dari koordinat GIS?`,
            onConfirm: () => {
                setConfirmState((prev) => ({ ...prev, show: false }));
                router.delete(route('web.superadmin.stop.delete', s.id), {
                    preserveScroll: true,
                });
            },
        });
    };

    // 3. NEWS CMS MODAL STATE (Full CRUD)
    const [isNewsModalOpen, setIsNewsModalOpen] = useState(false);
    const [editingNews, setEditingNews] = useState(null);
    const newsForm = useForm({
        id: null,
        title: '',
        category: 'SIARAN DARURAT',
        summary: '',
        content: '',
        image_url: '/images/news_brt_koridor5.jpg',
    });

    // 3.1 CAMPAIGN BANNER STATE & HANDLERS (MULTI-BANNER & CAROUSEL)
    const defaultCampaigns = [
        {
            id: 1,
            placement: 'routes_screen',
            badge_text: 'AYO NAIK BUS',
            tag: 'mjt',
            title: 'Naik TMB Yuk!',
            description: 'Cek jadwal koridor tujuan sekarang',
            target_route_code: 'TMB-01',
            bg_color_start: '#0A3B80',
            bg_color_end: '#1E60B5',
            is_active: true,
        }
    ];

    const campaignList = (campaigns && campaigns.length > 0) ? campaigns : defaultCampaigns;
    const [activeCarouselIndex, setActiveCarouselIndex] = useState(0);
    const [isCarouselPaused, setIsCarouselPaused] = useState(false);

    // Auto-slide effect jika banner > 1
    useEffect(() => {
        if (campaignList.length <= 1 || isCarouselPaused) return;
        const interval = setInterval(() => {
            setActiveCarouselIndex((prev) => (prev + 1) % campaignList.length);
        }, 4500);
        return () => clearInterval(interval);
    }, [campaignList.length, isCarouselPaused]);

    const activeCampaign = campaignList[activeCarouselIndex] || campaignList[0] || defaultCampaigns[0];
    const currentCampaign = activeCampaign; // Compatibility alias

    const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
    const campaignForm = useForm({
        id: null,
        placement: 'routes_screen',
        badge_text: 'AYO NAIK BUS',
        tag: 'mjt',
        title: 'Naik TMB Yuk!',
        description: 'Cek jadwal koridor tujuan sekarang',
        target_route_code: 'TMB-01',
        bg_color_start: '#0A3B80',
        bg_color_end: '#1E60B5',
        is_active: true,
    });

    const handleNextSlide = () => {
        setActiveCarouselIndex((prev) => (prev + 1) % campaignList.length);
    };

    const handlePrevSlide = () => {
        setActiveCarouselIndex((prev) => (prev - 1 + campaignList.length) % campaignList.length);
    };

    const openCreateCampaign = () => {
        campaignForm.reset();
        campaignForm.setData({
            id: null,
            placement: 'routes_screen',
            badge_text: 'AYO NAIK BUS',
            tag: 'promo',
            title: '',
            description: '',
            target_route_code: routes[0]?.code || 'TMB-01',
            bg_color_start: '#0A3B80',
            bg_color_end: '#1E60B5',
            is_active: true,
        });
        setIsCampaignModalOpen(true);
    };

    const openEditCampaign = (item) => {
        const c = item || activeCampaign;
        campaignForm.setData({
            id: c.id,
            placement: c.placement || 'routes_screen',
            badge_text: c.badge_text || 'AYO NAIK BUS',
            tag: c.tag || '',
            title: c.title || '',
            description: c.description || '',
            target_route_code: c.target_route_code || 'TMB-01',
            bg_color_start: c.bg_color_start || '#0A3B80',
            bg_color_end: c.bg_color_end || '#1E60B5',
            is_active: c.is_active ?? true,
        });
        setIsCampaignModalOpen(true);
    };

    const handleDeleteCampaign = (item) => {
        const target = item || activeCampaign;
        if (!target?.id) return;
        setConfirmState({
            show: true,
            title: 'Hapus Banner Kampanye',
            message: `Apakah Anda yakin ingin menghapus banner kampanye "${target.title}"?`,
            onConfirm: () => {
                setConfirmState((prev) => ({ ...prev, show: false }));
                router.delete(route('web.campaign.delete', target.id), {
                    preserveScroll: true,
                    onSuccess: () => {
                        setActiveCarouselIndex(0);
                    },
                });
            },
        });
    };

    const handleToggleCampaign = (campaignId) => {
        const targetId = campaignId || activeCampaign?.id;
        if (!targetId) return;
        router.post(route('web.campaign.toggle', targetId), {}, {
            preserveScroll: true,
        });
    };

    const handleSaveCampaign = (e) => {
        e.preventDefault();
        campaignForm.post(route('web.campaign.save'), {
            preserveScroll: true,
            onSuccess: () => {
                setIsCampaignModalOpen(false);
            },
        });
    };

    // 4. USER MODAL STATE
    const [isUserModalOpen, setIsUserModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [userModalTab, setUserModalTab] = useState('identitas'); // 'identitas', 'kontak', 'operasional'

    const userForm = useForm({
        id: null,
        name: '',
        username: '',
        nip: '',
        headunit_pin: '123456',
        nik: '',
        gender: 'Laki-laki',
        birth_place: 'Bandung',
        birth_date: '1990-01-01',
        email: '',
        password: '',
        phone: '',
        role: 'pengemudi',
        status: 'active',
        main_region: 'Kota Bandung',
        // Operasional
        sim_number: '',
        duty_shift: 'Shift Pagi (05:30 - 13:30 WIB)',
        assigned_bus_id: buses[0]?.id || '',
        new_bus_plate: '',
        new_bus_route_id: routes[0]?.id || '',
        new_bus_operator: 'Perum DAMRI Bandung',
        stop_name: stops[0]?.name || 'Halte Alun-Alun',
        passenger_category: 'Umum',
    });

    const openCreateUser = (defaultRole = 'pengemudi') => {
        userForm.setData({
            id: null,
            name: '',
            username: '',
            nip: defaultRole === 'penumpang' ? '' : 'DRV-3273-001',
            headunit_pin: defaultRole === 'pengemudi' ? '123456' : '',
            nik: '',
            gender: 'Laki-laki',
            birth_place: 'Bandung',
            birth_date: '1992-05-10',
            email: '',
            password: '',
            phone: '',
            role: defaultRole,
            status: 'active',
            main_region: 'Kota Bandung',
            sim_number: '',
            duty_shift: defaultRole === 'pengemudi' ? 'Shift Pagi (05:30 - 13:30 WIB)' : '',
            assigned_bus_id: defaultRole === 'pengemudi' ? (buses[0]?.id || '') : '',
            new_bus_plate: '',
            new_bus_route_id: routes[0]?.id || '',
            new_bus_operator: 'Perum DAMRI Bandung',
            stop_name: defaultRole === 'petugas' ? (stops[0]?.name || 'Halte Alun-Alun') : '',
            passenger_category: 'Umum',
        });
        setEditingUser(null);
        setIsUserModalOpen(true);
    };

    const handleRoleChange = (newRole) => {
        userForm.setData((prev) => ({
            ...prev,
            role: newRole,
            // Jika beralih ke penumpang, kosongkan NIP dan atribut dinas
            ...(newRole === 'penumpang' ? {
                nip: '',
                headunit_pin: '',
                nik: '',
                sim_number: '',
                assigned_bus_id: '',
                duty_shift: '',
                stop_name: '',
                passenger_category: prev.passenger_category || 'Umum',
            } : {}),
            ...(newRole === 'pengemudi' ? {
                headunit_pin: prev.headunit_pin || '123456',
                duty_shift: prev.duty_shift || 'Shift Pagi (05:30 - 13:30 WIB)',
                assigned_bus_id: prev.assigned_bus_id || (buses[0]?.id || ''),
                new_bus_operator: prev.new_bus_operator || 'Perum DAMRI Bandung',
            } : {}),
            ...(newRole === 'petugas' && !prev.duty_shift ? {
                duty_shift: 'Shift Pagi (05:30 - 13:30 WIB)',
                stop_name: stops[0]?.name || 'Halte Alun-Alun',
            } : {}),
        }));
    };

    const openEditUser = (u) => {
        const userBus = buses.find((b) => b.driver_id === u.id || (u.name && b.driver_name?.toLowerCase() === u.name.toLowerCase()));
        userForm.setData({
            id: u.id,
            name: u.name || '',
            username: u.username || '',
            nip: u.role === 'penumpang' ? '' : (u.nip || ''),
            headunit_pin: u.headunit_pin || (u.role === 'pengemudi' ? '123456' : ''),
            nik: u.nik || '',
            gender: u.gender || 'Laki-laki',
            birth_place: u.birth_place || 'Bandung',
            birth_date: u.birth_date ? String(u.birth_date).substring(0, 10) : '',
            email: u.email || '',
            password: '',
            phone: u.phone || '',
            role: u.role || 'pengemudi',
            status: u.status || 'active',
            main_region: u.main_region || 'Kota Bandung',
            sim_number: u.sim_number || '',
            duty_shift: u.duty_shift || (u.role === 'pengemudi' ? 'Shift Pagi (05:30 - 13:30 WIB)' : ''),
            assigned_bus_id: userBus?.id || '',
            new_bus_plate: '',
            new_bus_route_id: routes[0]?.id || '',
            new_bus_operator: u.operator_name || userBus?.operator_name || 'Perum DAMRI Bandung',
            stop_name: u.assigned_stop_name || stops[0]?.name || 'Halte Alun-Alun',
            passenger_category: u.passenger_category || 'Umum',
        });
        setEditingUser(u);
        setIsUserModalOpen(true);
    };

    const handleSaveUser = (e) => {
        e.preventDefault();
        const targetUrl = typeof route === 'function' ? route('web.superadmin.user') : '/web/superadmin/user';
        userForm.post(targetUrl, {
            preserveScroll: true,
            onSuccess: () => {
                setIsUserModalOpen(false);
                userForm.reset();
            },
            onError: (err) => {
                console.error('Save user validation error:', err);
                const firstMsg = Object.values(err)[0];
                if (firstMsg) {
                    triggerToast({
                        type: 'error',
                        title: 'Gagal Menyimpan Akun',
                        message: String(firstMsg),
                    });
                }
            },
        });
    };

    const handleDeleteUser = (u) => {
        setConfirmState({
            show: true,
            title: 'Hapus Akun Pengguna',
            message: `Yakin ingin menghapus akun ${u.name} (${u.role})?\nAkses login akan dicabut permanen.`,
            onConfirm: () => {
                setConfirmState((prev) => ({ ...prev, show: false }));
                router.delete(route('web.superadmin.user.delete', u.id), {
                    preserveScroll: true,
                });
            },
        });
    };

    return (
        <div className="space-y-3">
            {/* ALERT BANNER SOS DARURAT */}
            {activeSosBuses && activeSosBuses.length > 0 && (
                <div className="bg-red-500 text-white rounded-xl p-3.5 shadow-lg border border-red-600 animate-pulse">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <span className="text-xl">🚨</span>
                            <div>
                                <h3 className="font-bold text-sm tracking-wide uppercase">
                                    Peringatan Darurat: Sinyal Panic SOS Supir Aktif!
                                </h3>
                                <p className="text-xs text-red-100">
                                    {activeSosBuses.length} Armada Butuh Penanganan Segera oleh Tim Reaksi Cepat Dishub
                                </p>
                            </div>
                        </div>
                        <span className="px-2.5 py-1 bg-white text-red-600 text-xs font-bold rounded-lg uppercase">
                            Prioritas Tinggi
                        </span>
                    </div>
                </div>
            )}

            {/* Header Badge Superadmin Dishub (Hanya Ditampilkan di Beranda / Overview) */}
            {currentTab === 'overview' && (
                <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-[#0C4A9E] flex items-center justify-center shrink-0">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-sm font-bold text-slate-900">Dinas Perhubungan Kota Bandung</h2>
                                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-[#0C4A9E] border border-blue-100">
                                    Super Administrator
                                </span>
                            </div>
                            <p className="text-xs text-slate-500">
                                Sistem Manajemen Operasional Angkutan Perkotaan
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center flex-wrap gap-2">
                        <a
                            href="/web/export/tickets"
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                            title="Unduh Rekap Tiket Digital dalam format CSV/Excel"
                        >
                            <span>📥</span>
                            <span>Unduh Rekap Tiket</span>
                        </a>
                        <a
                            href="/web/export/fleet"
                            className="px-2.5 py-1.5 rounded-lg bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                            title="Unduh Rekap Kinerja Armada & Uji KIR dalam format CSV/Excel"
                        >
                            <span>📊</span>
                            <span>Unduh Rekap Armada</span>
                        </a>
                        <button
                            onClick={() => openCreateUser('pengemudi')}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                            title="Tambah Pengguna Baru (Pengemudi / Petugas / Operator / Penumpang)"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                            </svg>
                            <span>+ Tambah Akun</span>
                        </button>
                        <button
                            onClick={openCreateRoute}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Tambah Koridor
                        </button>
                        <button
                            onClick={openCreateStop}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            </svg>
                            Tambah Halte
                        </button>
                    </div>
                </div>
            )}

            {/* TAB: OVERVIEW (RINGKASAN EKSEKUTIF KOTA) */}
            {currentTab === 'overview' && (
                <div className="space-y-3">
                    {/* Stat Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                            <div className="text-xs font-medium text-slate-500 mb-0.5">Total Koridor</div>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-2xl font-bold text-slate-900">{routes.length}</span>
                                <span className="text-xs text-[#0C4A9E] font-medium">Trayek</span>
                            </div>
                            <div className="mt-1.5 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 pt-1.5">
                                <span>Titik Halte:</span>
                                <span className="font-semibold text-slate-700">{stops.length} Halte</span>
                            </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                            <div className="text-xs font-medium text-slate-500 mb-0.5">Armada Beroperasi</div>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-2xl font-bold text-emerald-600">
                                    {buses.filter(b => b.status === 'active').length}
                                </span>
                                <span className="text-xs text-slate-400 font-medium">/ {buses.length} Unit</span>
                            </div>
                            <div className="mt-1.5 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 pt-1.5">
                                <span>Operator:</span>
                                <span className="font-semibold text-slate-700">TMB, TMP, DAMRI</span>
                            </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                            <div className="text-xs font-medium text-slate-500 mb-0.5">Total Penumpang Hari Ini</div>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-2xl font-bold text-[#0C4A9E]">
                                    {stats?.totalPassengers || tickets.length || 0}
                                </span>
                                <span className="text-xs text-slate-500 font-medium">Transaksi</span>
                            </div>
                            <div className="mt-1.5 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 pt-1.5">
                                <span>Di Dalam Bus:</span>
                                <span className="font-semibold text-emerald-700">
                                    {stats?.currentOnboardPassengers ?? buses.reduce((acc, curr) => acc + (curr.current_passengers || 0), 0)} Orang ({stats?.occupancyRate || 68}%)
                                </span>
                            </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                            <div className="text-xs font-medium text-slate-500 mb-0.5">Pengguna Terdaftar</div>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-2xl font-bold text-slate-900">{stats?.totalUsers || usersList.length || 1}</span>
                                <span className="text-xs text-slate-500 font-medium">Akun</span>
                            </div>
                            <div className="mt-1.5 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 pt-1.5">
                                <span>Total Tiket:</span>
                                <span className="font-semibold text-slate-700">{tickets.length} Transaksi</span>
                            </div>
                        </div>
                    </div>

                    {/* MANAJEMEN BANNER KAMPANYE PROMOSI APLIKASI (CRUD & CAROUSEL) */}
                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2.5">
                                <span className="text-xl">📢</span>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                                            Banner Kampanye Promosi Aplikasi Penumpang
                                        </h3>
                                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#0C4A9E] border border-blue-200">
                                            {campaignList.length} Banner
                                        </span>
                                        {campaignList.length > 1 && (
                                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                                🎠 Mode Carousel Aktif
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500">
                                        Kelola penayangan banner promosi / ajakan ("Ayo Naik Bus") di layar Rute aplikasi Android Lalampah
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={openCreateCampaign}
                                    className="px-3.5 py-1.5 rounded-lg bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
                                >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                                    </svg>
                                    <span>+ Tambah Banner Baru</span>
                                </button>
                            </div>
                        </div>

                        {/* LIVE PREVIEW BANNER KAMPANYE (CAROUSEL JIKA > 1 BANNER) */}
                        <div
                            className="pt-1"
                            onMouseEnter={() => setIsCarouselPaused(true)}
                            onMouseLeave={() => setIsCarouselPaused(false)}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                    Pratinjau Tampilan di Aplikasi Android {campaignList.length > 1 && `(Slide ${activeCarouselIndex + 1} dari ${campaignList.length})`}:
                                </p>
                                {campaignList.length > 1 && (
                                    <span className="text-[10px] text-slate-400 font-medium">
                                        {isCarouselPaused ? '⏸️ Auto-slide dijeda' : '▶️ Auto-slide tiap 4.5 detik'}
                                    </span>
                                )}
                            </div>

                            {/* Carousel Main Container */}
                            <div className="relative max-w-2xl">
                                {/* Banner Card */}
                                <div
                                    className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 text-white transition-all duration-300 shadow-md ${
                                        !activeCampaign.is_active ? 'opacity-40 grayscale-[40%]' : ''
                                    }`}
                                    style={{
                                        background: `linear-gradient(135deg, ${activeCampaign.bg_color_start || '#0A3B80'}, ${activeCampaign.bg_color_end || '#1E60B5'})`
                                    }}
                                >
                                    {/* Geometric Overlay */}
                                    <div
                                        className="absolute right-0 top-0 bottom-0 w-36 opacity-10 bg-white pointer-events-none"
                                        style={{ clipPath: 'polygon(40% 0%, 100% 30%, 100% 100%, 0% 100%)' }}
                                    />

                                    <div className="relative z-10 space-y-1.5 max-w-md">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="px-2.5 py-0.5 rounded-md bg-[#FBBF24] text-[#0F172A] font-black text-[10px] tracking-wide uppercase shadow-2xs">
                                                {activeCampaign.badge_text || 'AYO NAIK BUS'}
                                            </span>
                                            {activeCampaign.tag && (
                                                <span className="text-[11px] font-bold text-slate-200">{activeCampaign.tag}</span>
                                            )}
                                            {activeCampaign.target_route_code && (
                                                <span className="px-2 py-0.5 rounded bg-white/20 text-white text-[10px] font-semibold">
                                                    Koridor: {activeCampaign.target_route_code}
                                                </span>
                                            )}
                                        </div>
                                        <h4 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                                            {activeCampaign.title}
                                        </h4>
                                        <p className="text-xs text-blue-100 leading-relaxed">
                                            {activeCampaign.description}
                                        </p>
                                    </div>
                                </div>

                                {/* Carousel Navigation Arrows (Hanya jika > 1 banner) */}
                                {campaignList.length > 1 && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={handlePrevSlide}
                                            aria-label="Slide Sebelumnya"
                                            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-xs transition-all shadow-md cursor-pointer z-20"
                                        >
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                                            </svg>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleNextSlide}
                                            aria-label="Slide Selanjutnya"
                                            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-xs transition-all shadow-md cursor-pointer z-20"
                                        >
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </button>
                                    </>
                                )}
                            </div>

                            {/* Carousel Indicators (Dots) jika > 1 banner */}
                            {campaignList.length > 1 && (
                                <div className="flex items-center justify-center gap-1.5 mt-2.5 max-w-2xl">
                                    {campaignList.map((c, idx) => (
                                        <button
                                            key={c.id || idx}
                                            type="button"
                                            onClick={() => setActiveCarouselIndex(idx)}
                                            className={`transition-all rounded-full cursor-pointer ${
                                                activeCarouselIndex === idx
                                                    ? 'w-6 h-2 bg-[#0C4A9E]'
                                                    : 'w-2 h-2 bg-slate-300 hover:bg-slate-400'
                                            }`}
                                            title={`Buka Slide ${idx + 1}: ${c.title}`}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Toolbar Aksi Cepat Slide Aktif */}
                            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100 max-w-2xl flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => handleToggleCampaign(activeCampaign.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer ${
                                        activeCampaign.is_active
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                            : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                                    }`}
                                >
                                    <span className={`w-2 h-2 rounded-full ${activeCampaign.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                                    <span>{activeCampaign.is_active ? 'Status: Aktif Tayang' : 'Status: Nonaktif'}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openEditCampaign(activeCampaign)}
                                    className="px-3 py-1.5 rounded-lg bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-bold transition-colors shadow-2xs flex items-center gap-1 cursor-pointer"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                    </svg>
                                    <span>Ubah Konten</span>
                                </button>
                                {campaignList.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteCampaign(activeCampaign)}
                                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors shadow-2xs flex items-center gap-1 cursor-pointer"
                                    >
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                        <span>Hapus Banner</span>
                                    </button>
                                )}
                            </div>

                            {!activeCampaign.is_active && (
                                <p className="text-xs text-rose-600 mt-2 font-medium flex items-center gap-1.5">
                                    <span>⚠️ Banner ini saat ini dinonaktifkan sehingga tersembunyi dari aplikasi penumpang Android.</span>
                                </p>
                            )}
                        </div>

                        {/* LIST DAFTAR SEMUA BANNER UNTUK PENGELOLAAN CEPAT */}
                        {campaignList.length > 1 && (
                            <div className="pt-3 border-t border-slate-100 space-y-2">
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Daftar Seluruh Slide Banner ({campaignList.length} Item):
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                                    {campaignList.map((banner, idx) => (
                                        <div
                                            key={banner.id || idx}
                                            onClick={() => setActiveCarouselIndex(idx)}
                                            className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                                                activeCarouselIndex === idx
                                                    ? 'border-[#0C4A9E] bg-blue-50/40 ring-1 ring-[#0C4A9E] shadow-2xs'
                                                    : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70'
                                            }`}
                                        >
                                            <div className="space-y-1">
                                                <div className="flex items-center justify-between text-[10px]">
                                                    <span className="font-bold text-slate-500">Slide #{idx + 1}</span>
                                                    <span className={`px-1.5 py-0.5 rounded font-bold ${
                                                        banner.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                                                    }`}>
                                                        {banner.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </span>
                                                </div>
                                                <h5 className="font-bold text-xs text-slate-900 truncate">
                                                    {banner.title}
                                                </h5>
                                                <p className="text-[10px] text-slate-500 truncate">
                                                    {banner.description}
                                                </p>
                                            </div>

                                            <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                                                <span className="text-[9px] font-mono text-slate-400">
                                                    {banner.target_route_code || 'Semua Rute'}
                                                </span>
                                                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditCampaign(banner)}
                                                        className="px-2 py-0.5 rounded bg-white hover:bg-[#0C4A9E] hover:text-white border border-slate-200 text-[10px] font-semibold text-slate-700 transition-colors cursor-pointer"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteCampaign(banner)}
                                                        className="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 text-[10px] font-semibold text-rose-700 transition-colors cursor-pointer"
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Donut & Bar Performance Analytics */}
                    <ServicePerformanceCharts
                        buses={buses}
                        stats={stats}
                        operatorName="Dishub Kota Bandung"
                    />

                    {/* Integrated Map View */}
                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
                        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h3 className="font-bold text-slate-900 text-xs sm:text-sm">Peta Monitoring Rute & Posisi Bus</h3>
                                <p className="text-xs text-slate-500">Pemantauan posisi armada bus, jalur rute koridor, dan halte di Bandung Raya</p>
                            </div>
                            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                GPS Aktif
                            </span>
                        </div>
                        <div className="relative">
                            <RealTimeTransitMap
                                buses={buses}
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

            {/* TAB: ARMADA */}
            {currentTab === 'armada' && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <h3 className="font-bold text-[#0D1B34] text-base">Monitoring Seluruh Armada Bus</h3>
                            <p className="text-xs text-slate-500">Data telematika GPS, okupansi penumpang, dan uji kelaikan KIR</p>
                        </div>
                        <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-[#0C4A9E] font-bold">
                            {buses.length} Unit Terdaftar
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                                <tr>
                                    <th className="px-3.5 py-2.5">Plat Nomor</th>
                                    <th className="px-3.5 py-2.5">Operator</th>
                                    <th className="px-3.5 py-2.5">Pengemudi</th>
                                    <th className="px-3.5 py-2.5">Rute / Trayek</th>
                                    <th className="px-3.5 py-2.5 text-center">Okupansi</th>
                                    <th className="px-3.5 py-2.5 text-center">Uji KIR</th>
                                    <th className="px-3.5 py-2.5 text-center">Status</th>
                                    <th className="px-3.5 py-2.5 text-center">Aksi (1 Bis 1 Barcode)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {paginatedBuses.map((bus) => {
                                    const kirDate = bus.kir_expiry_date ? new Date(bus.kir_expiry_date) : null;
                                    const isKirExpired = kirDate && kirDate < new Date();
                                    const isKirSoon = kirDate && !isKirExpired && (kirDate - new Date()) / (1000 * 60 * 60 * 24) <= 30;

                                    return (
                                        <tr
                                            key={bus.id}
                                            onClick={() => onSelectBus && onSelectBus(bus)}
                                            className="hover:bg-slate-50/80 cursor-pointer transition-colors group"
                                            title="Klik untuk membuka detail armada"
                                        >
                                            <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-900 group-hover:text-[#0C4A9E]">
                                                {bus.plate_number}
                                            </td>
                                            <td className="px-3.5 py-2.5 font-medium text-slate-800">{bus.operator_name}</td>
                                            <td className="px-3.5 py-2.5 text-slate-600">{bus.driver_name || '-'}</td>
                                            <td className="px-3.5 py-2.5 font-medium text-[#0C4A9E]">
                                                {bus.route?.code} - {bus.route?.name}
                                            </td>
                                            <td className="px-3.5 py-2.5 text-center font-medium">
                                                <span className="font-mono text-slate-800">{bus.current_passengers || 0}</span>
                                                <span className="text-slate-400 font-normal"> / {bus.capacity || 40}</span>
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
                                                            ? 'Uji Ulang Segera'
                                                            : `Laik s/d ${kirDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}`}
                                                    </span>
                                                ) : (
                                                    <span className="text-[10px] text-slate-400">Belum Terdata</span>
                                                )}
                                            </td>
                                            <td className="px-3.5 py-2.5 text-center">
                                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                                    bus.status === 'active'
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                                }`}>
                                                    <span className={`w-1 h-1 rounded-full ${bus.status === 'active' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                                                    {bus.status === 'active' ? 'Beroperasi' : 'Tidak Aktif'}
                                                </span>
                                            </td>
                                            <td className="px-3.5 py-2.5 text-center space-x-1.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                                <button
                                                    type="button"
                                                    onClick={() => onSelectBus && onSelectBus(bus)}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors border border-slate-200 shadow-2xs cursor-pointer"
                                                >
                                                    Detail
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedBusQr(bus)}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 hover:bg-[#0C4A9E] text-[#0C4A9E] hover:text-white text-xs font-bold transition-colors border border-blue-200 shadow-2xs cursor-pointer"
                                                    title="Lihat & Cetak Barcode Pembayaran QRIS untuk Unit Bis Ini"
                                                >
                                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                                    </svg>
                                                    QRIS Bis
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
                        totalItems={buses.length}
                        pageSize={busPageSize}
                        onPageChange={setBusPage}
                        onPageSizeChange={setBusPageSize}
                        pageSizeOptions={[5, 10, 20]}
                    />
                </div>
            )}

            {/* TAB: KORIDOR (GIS & TARIF) */}
            {currentTab === 'koridor' && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <h3 className="font-bold text-[#0D1B34] text-base">Daftar Koridor & Tarif Resmi</h3>
                            <p className="text-xs text-slate-500">Konfigurasi trayek bus perkotaan, tarif flat penumpang, dan halte singgah</p>
                        </div>
                        <button
                            onClick={openCreateRoute}
                            className="px-3 py-1.5 rounded-lg bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                            + Tambah Koridor
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                                <tr>
                                    <th className="px-3 py-2">Kode</th>
                                    <th className="px-3 py-2">Nama Trayek</th>
                                    <th className="px-3 py-2">Layanan</th>
                                    <th className="px-3 py-2 text-right">Tarif</th>
                                    <th className="px-3 py-2 text-center">Halte</th>
                                    <th className="px-3 py-2 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {paginatedRoutes.map((r) => (
                                    <tr key={r.id} className="hover:bg-slate-50">
                                        <td className="px-3 py-2 font-mono font-bold text-[#0C4A9E]">{r.code}</td>
                                        <td className="px-3 py-2 font-bold text-[#0D1B34]">{r.name}</td>
                                        <td className="px-3 py-2 text-slate-500">{r.service_type || 'BRT Utama'}</td>
                                        <td className="px-3 py-2 text-right font-mono font-bold text-emerald-600">
                                            Rp {Number(r.fare).toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-3 py-2 text-center">{r.stops_count || r.stops?.length || 0}</td>
                                        <td className="px-3 py-2 text-right space-x-1.5">
                                            <button
                                                type="button"
                                                onClick={() => onSelectRoute?.(r)}
                                                className="px-2 py-1 rounded bg-blue-50 text-[#0C4A9E] font-semibold text-[11px] hover:bg-blue-100 cursor-pointer"
                                            >
                                                Peta
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => openEditRoute(r)}
                                                className="px-2 py-1 rounded bg-slate-100 text-slate-700 font-semibold text-[11px] hover:bg-slate-200 cursor-pointer"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteRoute(r)}
                                                className="px-2 py-1 rounded bg-rose-50 text-rose-700 font-semibold text-[11px] hover:bg-rose-100 cursor-pointer"
                                            >
                                                Hapus
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <Pagination
                        currentPage={routePage}
                        totalItems={routes.length}
                        pageSize={routePageSize}
                        onPageChange={setRoutePage}
                        onPageSizeChange={setRoutePageSize}
                        pageSizeOptions={[5, 10, 20]}
                    />
                </div>
            )}

            {/* TAB: HALTE (GIS EDITOR) */}
            {currentTab === 'halte' && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <h3 className="font-bold text-[#0D1B34] text-base">Titik Halte & Shelter Integrasi GIS</h3>
                            <p className="text-xs text-slate-500">Koordinat geospasial lintang/bujur halte bus untuk akurasi peta telematika</p>
                        </div>
                        <button
                            onClick={openCreateStop}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                            + Tambah Halte
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                                <tr>
                                    <th className="px-3 py-2">Nama Halte</th>
                                    <th className="px-3 py-2">Koridor</th>
                                    <th className="px-3 py-2">Koordinat Lintang (Lat)</th>
                                    <th className="px-3 py-2">Bujur (Lng)</th>
                                    <th className="px-3 py-2 text-center">Transfer Point</th>
                                    <th className="px-3 py-2 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {paginatedStops.map((s) => (
                                    <tr key={s.id} className="hover:bg-slate-50">
                                        <td className="px-3 py-2 font-bold text-[#0D1B34]">{s.name}</td>
                                        <td className="px-3 py-2 font-mono text-[#0C4A9E]">{s.route?.code || '-'}</td>
                                        <td className="px-3 py-2 font-mono text-slate-600">
                                            {s.latitude != null || s.lat != null ? Number(s.latitude ?? s.lat).toFixed(6) : '-'}
                                        </td>
                                        <td className="px-3 py-2 font-mono text-slate-600">
                                            {s.longitude != null || s.lng != null ? Number(s.longitude ?? s.lng).toFixed(6) : '-'}
                                        </td>
                                        <td className="px-3 py-2 text-center">
                                            {s.is_transfer_point ? (
                                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                                    Hub Transit
                                                </span>
                                            ) : (
                                                <span className="text-slate-400 text-[10px]">Halte Reguler</span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2 text-right space-x-1.5">
                                            <button
                                                type="button"
                                                onClick={() => openEditStop(s)}
                                                className="px-2 py-1 rounded bg-slate-100 text-slate-700 font-semibold text-[11px] hover:bg-slate-200 cursor-pointer"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteStop(s)}
                                                className="px-2 py-1 rounded bg-rose-50 text-rose-700 font-semibold text-[11px] hover:bg-rose-100 cursor-pointer"
                                            >
                                                Hapus
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <Pagination
                        currentPage={stopPage}
                        totalItems={stops.length}
                        pageSize={stopPageSize}
                        onPageChange={setStopPage}
                        onPageSizeChange={setStopPageSize}
                        pageSizeOptions={[5, 10, 20]}
                    />
                </div>
            )}

            {/* TAB: AUDIT FORENSIK TIKET / TRANSAKSI HARIAN */}
            {(currentTab === 'audit_tiket' || currentTab === 'transaksi_harian') && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="font-bold text-[#0D1B34] text-base">Transaksi Harian & Audit Tiket QRIS</h3>
                                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                                    Real-Time Sync
                                </span>
                            </div>
                            <p className="text-xs text-slate-500">Log audit riwayat pembayaran digital & transaksi angkutan terintegrasi Dishub Bandung</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                placeholder="Cari Kode Tiket / Pengguna / Bis..."
                                value={ticketSearch}
                                onChange={(e) => setTicketSearch(e.target.value)}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs w-52 focus:ring-2 focus:ring-blue-500"
                            />
                            <select
                                value={ticketDateFilter}
                                onChange={(e) => setTicketDateFilter(e.target.value)}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-blue-500 bg-white"
                            >
                                <option value="ALL">Semua Tanggal</option>
                                <option value="TODAY">Hari Ini (Reset 00:00)</option>
                                <option value="YESTERDAY">Kemarin</option>
                            </select>
                        </div>
                    </div>

                    {/* KPI Rekapitulasi Transaksi Hari Ini */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white shadow-xs">
                            <div className="flex items-center justify-between text-xs text-emerald-100 mb-1">
                                <span className="font-medium">Total Transaksi Hari Ini</span>
                                <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-mono font-bold">Hari Ini</span>
                            </div>
                            <div className="text-2xl font-black font-mono">
                                {Number(stats?.todayPassengers || 0).toLocaleString('id-ID')}
                                <span className="text-xs font-normal text-emerald-100 ml-1">Tiket</span>
                            </div>
                            <span className="text-[10px] text-emerald-200 mt-1 block">
                                Penumpang terlayani di seluruh armada
                            </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
                            <span className="text-xs font-medium text-slate-500 mb-1 block">Omset Tiket Hari Ini</span>
                            <div className="text-2xl font-black text-emerald-600 font-mono">
                                Rp {Number(stats?.todayRevenue || 0).toLocaleString('id-ID')}
                            </div>
                            <span className="text-[10px] text-slate-400 mt-1 block">
                                Pendapatan tiket sah per hari ini
                            </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
                            <span className="text-xs font-medium text-slate-500 mb-1 block">QRIS Dinamis (bjb)</span>
                            <div className="text-2xl font-bold text-[#0C4A9E]">
                                {Number(stats?.todayBreakdown?.qris || 0).toLocaleString('id-ID')}
                                <span className="text-xs font-normal text-slate-400 ml-1">Transaksi</span>
                            </div>
                            <span className="text-[10px] text-blue-600 font-semibold mt-1 block">
                                Pembayaran non-tunai perbankan
                            </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
                            <span className="text-xs font-medium text-slate-500 mb-1 block">Tap E-Money / Kartu</span>
                            <div className="text-2xl font-bold text-amber-600">
                                {Number(stats?.todayBreakdown?.emoney || 0).toLocaleString('id-ID')}
                                <span className="text-xs font-normal text-slate-400 ml-1">Tap In</span>
                            </div>
                            <span className="text-[10px] text-slate-400 mt-1 block">
                                Kartu uang elektronik penumpang
                            </span>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                                <tr>
                                    <th className="px-3 py-2">Kode Tiket</th>
                                    <th className="px-3 py-2">Waktu Transaksi</th>
                                    <th className="px-3 py-2">Penumpang</th>
                                    <th className="px-3 py-2">Koridor / Rute</th>
                                    <th className="px-3 py-2">Armada Bis</th>
                                    <th className="px-3 py-2">Metode Bayar</th>
                                    <th className="px-3 py-2 text-right">Tarif</th>
                                    <th className="px-3 py-2 text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {paginatedTickets.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="px-4 py-8 text-center text-slate-400">
                                            <p className="font-medium text-slate-600">Belum ada transaksi tiket hari ini.</p>
                                            <p className="text-xs text-slate-400 mt-1">Data transaksi baru akan tercatat otomatis saat penumpang melakukan scan barcode / pembayaran tiket.</p>
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedTickets.map((t) => (
                                        <tr key={t.id} className="hover:bg-slate-50">
                                            <td className="px-3 py-2 font-mono font-bold text-[#0C4A9E]">{t.ticket_code}</td>
                                            <td className="px-3 py-2 text-slate-500 font-mono">
                                                {t.created_at ? new Date(t.created_at).toLocaleString('id-ID') : '-'}
                                            </td>
                                            <td className="px-3 py-2 font-semibold text-slate-800">{t.user?.name || 'Anonim'}</td>
                                            <td className="px-3 py-2 font-medium text-slate-700">
                                                {t.route?.code} - {t.route?.name}
                                            </td>
                                            <td className="px-3 py-2 font-mono text-slate-600">
                                                {t.bus?.plate_number || '-'}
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
                                                    t.status === 'active'
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : t.status === 'in_trip'
                                                        ? 'bg-indigo-100 text-indigo-800'
                                                        : t.status === 'used'
                                                        ? 'bg-slate-100 text-slate-700'
                                                        : 'bg-rose-100 text-rose-700'
                                                }`}>
                                                    {t.status === 'active' ? 'Aktif' : t.status === 'in_trip' ? 'Di Perjalanan' : t.status === 'used' ? 'Terpakai' : 'Kedaluwarsa'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    <Pagination
                        currentPage={ticketPage}
                        totalItems={filteredTickets.length}
                        pageSize={ticketPageSize}
                        onPageChange={setTicketPage}
                        onPageSizeChange={setTicketPageSize}
                        pageSizeOptions={[5, 10, 20]}
                    />
                </div>
            )}

            {/* TAB: CMS BERITA (Full CRUD: Tambah, Baca, Edit, Hapus) */}
            {currentTab === 'cms_berita' && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <h3 className="font-bold text-[#0D1B34] text-base">CMS Berita & Pengumuman Penumpang</h3>
                            <p className="text-xs text-slate-500">Publikasi siaran resmi Dishub mengenai perubahan jadwal, rute, atau tarif</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                newsForm.setData({
                                    id: null,
                                    title: '',
                                    category: 'SIARAN DARURAT',
                                    summary: '',
                                    content: '',
                                    image_url: '/images/news_brt_koridor5.jpg',
                                });
                                setEditingNews(null);
                                setIsNewsModalOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                            + Buat Siaran Baru
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                                <tr>
                                    <th className="px-3 py-2">Judul Berita</th>
                                    <th className="px-3 py-2">Kategori</th>
                                    <th className="px-3 py-2">Ringkasan</th>
                                    <th className="px-3 py-2 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {news.map((n) => (
                                    <tr key={n.id} className="hover:bg-slate-50">
                                        <td className="px-3 py-2 font-bold text-[#0D1B34]">{n.title}</td>
                                        <td className="px-3 py-2">
                                            <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">
                                                {n.category || 'INFO'}
                                            </span>
                                        </td>
                                        <td className="px-3 py-2 text-slate-500 max-w-md truncate">{n.summary || n.content}</td>
                                        <td className="px-3 py-2 text-right space-x-1.5">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    newsForm.setData({
                                                        id: n.id,
                                                        title: n.title,
                                                        category: n.category || 'INFO',
                                                        summary: n.summary || '',
                                                        content: n.content || '',
                                                        image_url: n.image_url || '/images/news_brt_koridor5.jpg',
                                                    });
                                                    setEditingNews(n);
                                                    setIsNewsModalOpen(true);
                                                }}
                                                className="px-2 py-1 rounded bg-slate-100 text-slate-700 font-semibold text-[11px] hover:bg-slate-200 cursor-pointer"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setConfirmState({
                                                        show: true,
                                                        title: 'Hapus Berita / Warta',
                                                        message: `Hapus berita '${n.title}'?\nBerita ini akan hilang dari aplikasi mobile pengguna.`,
                                                        onConfirm: () => {
                                                            setConfirmState((prev) => ({ ...prev, show: false }));
                                                            router.delete(route('web.superadmin.news.delete', n.id), { preserveScroll: true });
                                                        },
                                                    });
                                                }}
                                                className="px-2 py-1 rounded bg-rose-50 text-rose-700 font-semibold text-[11px] hover:bg-rose-100 cursor-pointer"
                                            >
                                                Hapus
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* TAB: USERS */}
            {currentTab === 'users' && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <h3 className="font-bold text-[#0D1B34] text-base">Manajemen Akun Pengguna & Driver (RBAC)</h3>
                            <p className="text-xs text-slate-500">Kelola kredensial akses Pengemudi Bus, Petugas Halte, Operator, dan Penumpang</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => openCreateUser('pengemudi')}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                            + Tambah Pengguna Baru
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200">
                                <tr>
                                    <th className="px-3.5 py-2.5">User ID & NIP</th>
                                    <th className="px-3.5 py-2.5">Identitas Pengguna</th>
                                    <th className="px-3.5 py-2.5">Kontak & Wilayah</th>
                                    <th className="px-3.5 py-2.5 text-center">Peran & Status</th>
                                    <th className="px-3.5 py-2.5">Penugasan / Kategori</th>
                                    <th className="px-3.5 py-2.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {paginatedUsers.map((u) => {
                                    const userBus = buses.find((b) => b.driver_id === u.id || (u.name && b.driver_name?.toLowerCase() === u.name.toLowerCase()));
                                    return (
                                        <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="px-3.5 py-2.5 align-top">
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="px-1.5 py-0.5 rounded font-mono font-black bg-slate-100 border border-slate-200 text-slate-800 text-[10px]" title="User ID Sistem (Kredensial Login Head Unit)">
                                                            ID: #{u.id}
                                                        </span>
                                                        {u.role === 'pengemudi' && (
                                                            <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1 py-0.5 rounded border border-amber-200">
                                                                Head Unit
                                                            </span>
                                                        )}
                                                    </div>
                                                    {u.nip ? (
                                                        <span className="font-mono text-[11px] font-bold text-indigo-700 tracking-tight" title="Nomor Induk Pegawai / Driver ID">
                                                            {u.nip}
                                                        </span>
                                                    ) : (
                                                        <span className="text-[10px] text-slate-400 italic">Belum ada NIP</span>
                                                    )}
                                                    {u.role === 'pengemudi' && (
                                                        <span className="font-mono text-[10px] font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 inline-block w-fit" title="PIN Layar Sentuh Head Unit Bus">
                                                            PIN: {u.headunit_pin || '123456'}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-3.5 py-2.5 align-top">
                                                <div className="font-bold text-[#0D1B34] flex items-center gap-1.5">
                                                    {u.name}
                                                    {u.gender && (
                                                        <span className={`text-[9px] px-1 py-0.2 rounded font-semibold ${
                                                            u.gender === 'Perempuan' ? 'bg-pink-50 text-pink-700 border border-pink-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
                                                        }`} title={`Jenis Kelamin: ${u.gender}`}>
                                                            {u.gender === 'Perempuan' ? 'P' : 'L'}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2 mt-0.5 text-[10px]">
                                                    {u.username && (
                                                        <span className="font-mono text-emerald-600 font-medium">@{u.username}</span>
                                                    )}
                                                    {u.nik && (
                                                        <span className="font-mono text-slate-500 font-medium" title="NIK (16 Digit)">
                                                            NIK: {u.nik}
                                                        </span>
                                                    )}
                                                </div>
                                                {(u.birth_place || u.birth_date) && (
                                                    <div className="text-[10px] text-slate-400 mt-0.5">
                                                        {u.birth_place ? `${u.birth_place}, ` : ''}{u.birth_date ? String(u.birth_date).substring(0, 10) : ''}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-3.5 py-2.5 align-top">
                                                <div className="text-slate-700 font-medium">{u.email}</div>
                                                <div className="font-mono text-[11px] text-slate-500 mt-0.5">{u.phone || '-'}</div>
                                                <div className="text-[10px] text-slate-400 mt-0.5">{u.main_region || 'Kota Bandung'}</div>
                                            </td>
                                            <td className="px-3.5 py-2.5 align-top text-center">
                                                <div className="flex flex-col items-center gap-1">
                                                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                        u.role === 'superadmin'
                                                            ? 'bg-purple-100 text-purple-800'
                                                            : u.role === 'operator'
                                                            ? 'bg-blue-100 text-[#0C4A9E]'
                                                            : u.role === 'petugas'
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : u.role === 'pengemudi'
                                                            ? 'bg-amber-100 text-amber-800'
                                                            : 'bg-slate-100 text-slate-700'
                                                    }`}>
                                                        {u.role}
                                                    </span>
                                                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-medium ${
                                                        u.status === 'inactive'
                                                            ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                                            : u.status === 'suspended'
                                                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                    }`}>
                                                        <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'inactive' ? 'bg-slate-400' : u.status === 'suspended' ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                                                        {u.status === 'inactive' ? 'Nonaktif' : u.status === 'suspended' ? 'Cuti / Suspend' : 'Aktif'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-3.5 py-2.5 align-top">
                                                {u.role === 'pengemudi' && (
                                                    <div className="space-y-0.5 text-[11px]">
                                                        <div className="font-semibold text-slate-800 flex items-center gap-1">
                                                            <span className="text-[10px] text-slate-400">Bus:</span>
                                                            {userBus ? (
                                                                <span className="font-mono bg-blue-50 text-[#0C4A9E] px-1 rounded border border-blue-200 font-bold">
                                                                    {userBus.plate_number}
                                                                </span>
                                                            ) : (
                                                                <span className="text-slate-400 italic text-[10px]">Belum Ditugaskan</span>
                                                            )}
                                                        </div>
                                                        {u.sim_number && (
                                                            <div className="text-[10px] font-mono text-slate-500">
                                                                {u.sim_number}
                                                            </div>
                                                        )}
                                                        {u.duty_shift && (
                                                            <div className="text-[10px] text-amber-700 font-medium">
                                                                {u.duty_shift}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                                {u.role === 'petugas' && (
                                                    <div className="space-y-0.5 text-[11px]">
                                                        <div className="font-semibold text-emerald-800">
                                                            {u.assigned_stop_name || 'Halte Alun-Alun'}
                                                        </div>
                                                        {u.duty_shift && (
                                                            <div className="text-[10px] text-slate-500">
                                                                {u.duty_shift}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                                {u.role === 'operator' && (
                                                    <div className="text-[11px] font-semibold text-[#0C4A9E]">
                                                        {u.operator_name || 'Perum DAMRI Bandung'}
                                                    </div>
                                                )}
                                                {u.role === 'penumpang' && (
                                                    <div className="space-y-0.5">
                                                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                            {u.passenger_category || 'Umum'}
                                                        </span>
                                                    </div>
                                                )}
                                                {u.role === 'superadmin' && (
                                                    <span className="text-[10px] text-purple-700 font-medium">
                                                        Dishub Pengendali Kota
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3.5 py-2.5 align-top text-right space-x-1.5 whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditUser(u)}
                                                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold text-[11px] hover:bg-slate-200 hover:text-slate-900 transition-colors cursor-pointer shadow-2xs"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteUser(u)}
                                                    className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold text-[11px] hover:bg-rose-100 transition-colors cursor-pointer shadow-2xs"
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
                        currentPage={userPage}
                        totalItems={usersList.length}
                        pageSize={userPageSize}
                        onPageChange={setUserPage}
                        onPageSizeChange={setUserPageSize}
                        pageSizeOptions={[5, 10, 20]}
                    />
                </div>
            )}

            {/* MODAL KORIDOR RUTE */}
            {isRouteModalOpen && (
                <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-slate-200">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="font-bold text-[#0D1B34] text-base">
                                {editingRoute ? 'Edit Trayek Koridor' : 'Tambah Trayek Baru'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsRouteModalOpen(false)}
                                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center font-bold text-lg cursor-pointer"
                            >
                                &times;
                            </button>
                        </div>
                        <form onSubmit={handleSaveRoute} className="p-4 sm:p-5 space-y-3.5">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Kode Koridor</label>
                                    <input
                                        type="text"
                                        value={routeForm.data.code}
                                        onChange={(e) => routeForm.setData('code', e.target.value)}
                                        placeholder="e.g. TMB-01"
                                        required
                                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono font-semibold uppercase"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Tarif Flat (Rp)</label>
                                    <input
                                        type="number"
                                        value={routeForm.data.fare}
                                        onChange={(e) => routeForm.setData('fare', e.target.value)}
                                        required
                                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono font-semibold"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nama Trayek Resmi</label>
                                <input
                                    type="text"
                                    value={routeForm.data.name}
                                    onChange={(e) => routeForm.setData('name', e.target.value)}
                                    placeholder="e.g. Cibiru - Elang"
                                    required
                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Terminal Asal</label>
                                    <input
                                        type="text"
                                        value={routeForm.data.origin}
                                        onChange={(e) => routeForm.setData('origin', e.target.value)}
                                        placeholder="e.g. Terminal Cibiru"
                                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Terminal Tujuan</label>
                                    <input
                                        type="text"
                                        value={routeForm.data.destination}
                                        onChange={(e) => routeForm.setData('destination', e.target.value)}
                                        placeholder="e.g. Terminal Elang"
                                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium"
                                    />
                                </div>
                            </div>
                            <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsRouteModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={routeForm.processing}
                                    className="px-5 py-2 rounded-xl bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-bold shadow-md cursor-pointer"
                                >
                                    {routeForm.processing ? 'Menyimpan...' : 'Simpan Koridor'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL TITIK HALTE GIS */}
            {isStopModalOpen && (
                <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-slate-200">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="font-bold text-[#0D1B34] text-base">
                                {editingStop ? 'Edit Koordinat Titik Halte' : 'Tambah Halte Singgah Baru'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsStopModalOpen(false)}
                                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center font-bold text-lg cursor-pointer"
                            >
                                &times;
                            </button>
                        </div>
                        <form onSubmit={handleSaveStop} className="p-4 sm:p-5 space-y-3.5">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nama Halte / Shelter</label>
                                <input
                                    type="text"
                                    value={stopForm.data.name}
                                    onChange={(e) => stopForm.setData('name', e.target.value)}
                                    required
                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Koridor Rute Terkait</label>
                                <select
                                    value={stopForm.data.transit_route_id}
                                    onChange={(e) => stopForm.setData('transit_route_id', e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                                >
                                    {routes.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.code} - {r.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {/* Peta Interaktif Pemilihan Titik Halte */}
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="text-xs font-bold text-slate-700 uppercase">
                                        Pilih Titik di Peta (Geser / Klik Marker 🚏)
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleGetGpsCurrentLocation}
                                        className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200 transition-colors flex items-center gap-1 cursor-pointer"
                                        title="Gunakan titik koordinat GPS lokasi perangkat Anda saat ini"
                                    >
                                        <span>📍</span> Titik GPS Saya
                                    </button>
                                </div>
                                <div className="rounded-xl overflow-hidden border border-slate-200 shadow-inner">
                                    <LocationPickerMap
                                        latitude={Number(stopForm.data.lat) || -6.9175}
                                        longitude={Number(stopForm.data.lng) || 107.6191}
                                        onChange={handleStopCoordFromMap}
                                        height="200px"
                                    />
                                </div>
                            </div>

                            {/* Satu Form Input Koordinat (Latitude, Longitude) */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                    Koordinat Titik Halte (Latitude, Longitude)
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={stopForm.data.coordinate || `${stopForm.data.lat}, ${stopForm.data.lng}`}
                                        onChange={(e) => handleStopCoordTextChange(e.target.value)}
                                        placeholder="-6.917500, 107.619100"
                                        required
                                        className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-xs font-mono font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 shadow-sm"
                                    />
                                    <span className="absolute left-3 top-2.5 text-xs">🗺️</span>
                                </div>
                                <p className="mt-1 text-[11px] text-slate-500">
                                    Klik titik mana saja di peta, geser pin 🚏, atau paste langsung koordinat dari Google Maps.
                                </p>
                            </div>

                            <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsStopModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={stopForm.processing}
                                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md cursor-pointer"
                                >
                                    {stopForm.processing ? 'Menyimpan...' : 'Simpan Titik Halte'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL EMERGENCY BROADCAST CMS */}
            {isNewsModalOpen && (
                <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-slate-200">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="font-bold text-[#0D1B34] text-base">
                                {editingNews ? 'Edit Siaran Pengumuman' : 'Buat Siaran Pengumuman Baru'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsNewsModalOpen(false)}
                                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center font-bold text-lg cursor-pointer"
                            >
                                &times;
                            </button>
                        </div>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                newsForm.post(route('web.superadmin.news'), {
                                    preserveScroll: true,
                                    onSuccess: () => {
                                        setIsNewsModalOpen(false);
                                        newsForm.reset();
                                    },
                                });
                            }}
                            className="p-4 sm:p-5 space-y-3.5"
                        >
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Judul Pengumuman</label>
                                <input
                                    type="text"
                                    value={newsForm.data.title}
                                    onChange={(e) => newsForm.setData('title', e.target.value)}
                                    required
                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Kategori</label>
                                    <select
                                        value={newsForm.data.category}
                                        onChange={(e) => newsForm.setData('category', e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                                    >
                                        <option value="SIARAN DARURAT">SIARAN DARURAT</option>
                                        <option value="INFO OPERASIONAL">INFO OPERASIONAL</option>
                                        <option value="UPDATE TRAYEK">UPDATE TRAYEK</option>
                                        <option value="PROMO TARIF">PROMO TARIF</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">URL Gambar</label>
                                    <input
                                        type="text"
                                        value={newsForm.data.image_url}
                                        onChange={(e) => newsForm.setData('image_url', e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Isi Berita Lengkap</label>
                                <textarea
                                    rows="4"
                                    value={newsForm.data.content}
                                    onChange={(e) => newsForm.setData('content', e.target.value)}
                                    required
                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                                />
                            </div>
                            <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsNewsModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={newsForm.processing}
                                    className="px-5 py-2 rounded-xl bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-bold shadow-md cursor-pointer"
                                >
                                    {newsForm.processing ? 'Menyimpan...' : 'Publikasikan Siaran'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL USER / PENGGUNA ADAPTIF SESUAI ROLE */}
            {isUserModalOpen && (
                <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col border border-slate-200 overflow-hidden">
                        {/* Modal Header */}
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                            <div>
                                <h3 className="font-bold text-[#0D1B34] text-base">
                                    {editingUser ? 'Edit Kredensial & Profil Pengguna' : 'Tambah Akun Pengguna Baru'}
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Pilih peran pengguna di awal untuk memuat formulir yang sesuai
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsUserModalOpen(false)}
                                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 flex items-center justify-center font-bold text-xl cursor-pointer transition-colors"
                            >
                                &times;
                            </button>
                        </div>

                        {/* LANGKAH 1: PILIH PERAN PENGGUNA (ROLE) SEJAK AWAL */}
                        <div className="p-4 sm:p-5 bg-slate-50/70 border-b border-slate-200">
                            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2">
                                1. Tentukan Peran / Role Pengguna:
                            </label>
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                {[
                                    { key: 'penumpang', icon: '🧍', label: 'Penumpang', desc: 'Komuter Publik' },
                                    { key: 'pengemudi', icon: '🚌', label: 'Pengemudi', desc: 'Driver & Head Unit' },
                                    { key: 'petugas', icon: '🏢', label: 'Petugas', desc: 'Verifikator Halte' },
                                    { key: 'operator', icon: '🚍', label: 'Operator', desc: 'DAMRI / TMP' },
                                    { key: 'superadmin', icon: '🛡️', label: 'Admin', desc: 'Pusat Dishub' },
                                ].map((item) => {
                                    const isSelected = userForm.data.role === item.key;
                                    return (
                                        <button
                                            key={item.key}
                                            type="button"
                                            onClick={() => handleRoleChange(item.key)}
                                            className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                                                isSelected
                                                    ? 'bg-blue-50 border-[#0C4A9E] ring-2 ring-[#0C4A9E]/20 text-[#0C4A9E] shadow-2xs'
                                                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-base">{item.icon}</span>
                                                {isSelected && (
                                                    <span className="w-2 h-2 rounded-full bg-[#0C4A9E]" />
                                                )}
                                            </div>
                                            <div className="mt-1.5">
                                                <div className="font-bold text-xs leading-tight">{item.label}</div>
                                                <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{item.desc}</div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* LANGKAH 2: FORM DINAMIS SESUAI ROLE */}
                        <form onSubmit={handleSaveUser} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                            {/* Validation Errors Banner */}
                            {userForm.errors && Object.keys(userForm.errors).length > 0 && (
                                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs space-y-1">
                                    <p className="font-bold flex items-center gap-1.5">
                                        <span>⚠️</span> Terdapat isian yang belum sesuai:
                                    </p>
                                    <ul className="list-disc list-inside text-[11px] space-y-0.5">
                                        {Object.entries(userForm.errors).map(([field, msg]) => (
                                            <li key={field}>{msg}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {/* FORM KHUSUS PENUMPANG */}
                            {userForm.data.role === 'penumpang' && (
                                <div className="space-y-4 animate-in fade-in duration-150">
                                    <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl flex items-start gap-3">
                                        <div className="text-xl">🧍</div>
                                        <div>
                                            <h4 className="text-xs font-bold text-[#0C4A9E]">
                                                Form Akun Penumpang Komuter
                                            </h4>
                                            <p className="text-[11px] text-slate-600 mt-0.5">
                                                Penumpang hanya memerlukan data identitas dasar dan kontak. Penumpang <strong>tidak memerlukan NIP, SIM, ataupun penugasan armada bus</strong>.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Nama Lengkap Penumpang <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.name}
                                                onChange={(e) => userForm.setData('name', e.target.value)}
                                                required
                                                placeholder="e.g. Salsabila Putri"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Kategori Penumpang Subsidi (Dishub Bandung) <span className="text-rose-500">*</span>
                                            </label>
                                            <select
                                                value={userForm.data.passenger_category || 'Umum'}
                                                onChange={(e) => userForm.setData('passenger_category', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white focus:ring-1 focus:ring-[#0C4A9E]"
                                            >
                                                <option value="Umum">Umum (Tarif Reguler Rp 4.900)</option>
                                                <option value="Pelajar / Mahasiswa">Pelajar / Mahasiswa (Tarif Subsidi Rp 2.000)</option>
                                                <option value="Lansia (≥60 Tahun)">Lansia ≥60 Tahun (Bebas Biaya / Rp 0)</option>
                                                <option value="Penyandang Disabilitas">Penyandang Disabilitas (Bebas Biaya / Rp 0)</option>
                                            </select>
                                            <span className="text-[10px] text-slate-400">
                                                Menentukan otomatis diskon/subsidi tarif transit 2 jam Dishub
                                            </span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Email Akun <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="email"
                                                value={userForm.data.email}
                                                onChange={(e) => userForm.setData('email', e.target.value)}
                                                required
                                                placeholder="penumpang@gmail.com"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                            <span className="text-[10px] text-slate-400">Digunakan untuk login di aplikasi Lalampah</span>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Nomor WhatsApp / HP
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.phone || ''}
                                                onChange={(e) => userForm.setData('phone', e.target.value)}
                                                placeholder="+62 812 3456 7890"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                            <span className="text-[10px] text-slate-400">Untuk bukti e-tiket & notifikasi transit</span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Password {editingUser && <span className="font-normal text-slate-400">(Opsional)</span>}
                                                {!editingUser && <span className="text-rose-500">*</span>}
                                            </label>
                                            <input
                                                type="password"
                                                value={userForm.data.password}
                                                onChange={(e) => userForm.setData('password', e.target.value)}
                                                placeholder={editingUser ? 'Kosongkan jika tetap' : 'Min. 8 karakter'}
                                                required={!editingUser}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Wilayah Domisili
                                            </label>
                                            <select
                                                value={userForm.data.main_region || 'Kota Bandung'}
                                                onChange={(e) => userForm.setData('main_region', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-1 focus:ring-[#0C4A9E]"
                                            >
                                                <option value="Kota Bandung">Kota Bandung</option>
                                                <option value="Kab. Bandung">Kab. Bandung</option>
                                                <option value="Kota Cimahi">Kota Cimahi</option>
                                                <option value="Kab. Bandung Barat">Kab. Bandung Barat</option>
                                                <option value="Kab. Sumedang">Kab. Sumedang</option>
                                                <option value="Luar Bandung Raya">Luar Bandung Raya</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Status Akun
                                            </label>
                                            <select
                                                value={userForm.data.status || 'active'}
                                                onChange={(e) => userForm.setData('status', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-1 focus:ring-[#0C4A9E]"
                                            >
                                                <option value="active">🟢 Aktif</option>
                                                <option value="inactive">⚪ Nonaktif</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* FORM KHUSUS PENGEMUDI BUS */}
                            {userForm.data.role === 'pengemudi' && (
                                <div className="space-y-4 animate-in fade-in duration-150">
                                    {/* Info Head Unit Driver */}
                                    <div className="p-3.5 bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-50 border border-blue-200/90 rounded-xl flex items-center justify-between shadow-2xs">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-9 h-9 rounded-xl bg-[#0C4A9E] text-white flex items-center justify-center font-black text-base shadow-xs">
                                                📟
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-bold text-slate-800">
                                                        Kredensial Terminal Head Unit Bus:
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded font-mono font-black bg-emerald-600 text-white text-[11px] shadow-2xs">
                                                        PIN: {userForm.data.headunit_pin || '123456'}
                                                    </span>
                                                </div>
                                                <p className="text-[10px] text-slate-500 mt-0.5">
                                                    Supir login di terminal Head Unit bus menggunakan <strong>User ID {editingUser ? `#${editingUser.id}` : '(Dibuat otomatis)'}</strong> atau <strong>NIP</strong>, dengan <strong>PIN: {userForm.data.headunit_pin || '123456'}</strong>.
                                                </p>
                                            </div>
                                        </div>
                                        {editingUser && (
                                            <span className="px-2.5 py-1 rounded-lg bg-[#0C4A9E] text-white font-mono font-black text-xs shadow-2xs">
                                                USER ID: #{editingUser.id}
                                            </span>
                                        )}
                                    </div>

                                    <div className="space-y-3 p-3.5 bg-slate-50/60 rounded-xl border border-slate-200/70">
                                        <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                            A. Identitas Pengemudi & Kredensial Head Unit
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                    Nama Pengemudi <span className="text-rose-500">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    value={userForm.data.name}
                                                    onChange={(e) => userForm.setData('name', e.target.value)}
                                                    required
                                                    placeholder="e.g. Hendra Gunawan"
                                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold focus:ring-1 focus:ring-[#0C4A9E]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                    NIP / ID Driver <span className="text-rose-500">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    value={userForm.data.nip || ''}
                                                    onChange={(e) => userForm.setData('nip', e.target.value.toUpperCase())}
                                                    required
                                                    placeholder="e.g. DRV-3273-001"
                                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono uppercase focus:ring-1 focus:ring-[#0C4A9E]"
                                                />
                                                <span className="text-[10px] text-slate-400">ID login terminal Head Unit</span>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-[#0C4A9E] uppercase mb-1 flex items-center gap-1">
                                                    <span>🔢</span> PIN Head Unit <span className="text-rose-500">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    maxLength={6}
                                                    value={userForm.data.headunit_pin || ''}
                                                    onChange={(e) => userForm.setData('headunit_pin', e.target.value.replace(/\D/g, ''))}
                                                    required
                                                    placeholder="123456"
                                                    className="w-full px-3 py-2 rounded-lg border-2 border-indigo-200 bg-indigo-50/50 text-xs font-mono font-bold text-indigo-900 focus:ring-1 focus:ring-[#0C4A9E] tracking-widest text-center"
                                                />
                                                <span className="text-[10px] text-indigo-600 font-medium">PIN 6 digit keypad di bus</span>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                    Nomor SIM B1 / B2
                                                </label>
                                                <input
                                                    type="text"
                                                    value={userForm.data.sim_number || ''}
                                                    onChange={(e) => userForm.setData('sim_number', e.target.value.toUpperCase())}
                                                    placeholder="e.g. SIM-B2-32739010"
                                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono uppercase focus:ring-1 focus:ring-[#0C4A9E]"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3 p-3.5 bg-amber-50/40 rounded-xl border border-amber-200/60">
                                        <h4 className="text-[11px] font-bold text-amber-900 uppercase tracking-wide">
                                            B. Penugasan Armada & Shift Dinas
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                    Tugaskan ke Armada Bus
                                                </label>
                                                <select
                                                    value={userForm.data.assigned_bus_id || ''}
                                                    onChange={(e) => userForm.setData('assigned_bus_id', e.target.value)}
                                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white font-semibold focus:ring-1 focus:ring-[#0C4A9E]"
                                                >
                                                    <option value="">-- Belum Ditugaskan / Cadangan --</option>
                                                    {buses.map((b) => (
                                                        <option key={b.id} value={b.id}>
                                                            {b.plate_number} - {b.route?.code || 'Rute'} ({b.operator_name || 'DAMRI'})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                    Shift Jam Kerja
                                                </label>
                                                <select
                                                    value={userForm.data.duty_shift || 'Shift Pagi (05:30 - 13:30 WIB)'}
                                                    onChange={(e) => userForm.setData('duty_shift', e.target.value)}
                                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-1 focus:ring-[#0C4A9E]"
                                                >
                                                    <option value="Shift Pagi (05:30 - 13:30 WIB)">Shift Pagi (05:30 - 13:30 WIB)</option>
                                                    <option value="Shift Siang (13:00 - 21:00 WIB)">Shift Siang (13:00 - 21:00 WIB)</option>
                                                    <option value="Shift Penuh (05:30 - 21:30 WIB)">Shift Penuh (05:30 - 21:30 WIB)</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                    Konsorsium Operator
                                                </label>
                                                <select
                                                    value={userForm.data.new_bus_operator || 'Perum DAMRI Bandung'}
                                                    onChange={(e) => userForm.setData('new_bus_operator', e.target.value)}
                                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-1 focus:ring-[#0C4A9E]"
                                                >
                                                    <option value="Perum DAMRI Bandung">Perum DAMRI Bandung</option>
                                                    <option value="Trans Metro Pasundan">Trans Metro Pasundan (TMP)</option>
                                                    <option value="TMB Dinas Perhubungan">TMB Dinas Perhubungan</option>
                                                    <option value="PT Big Bird Transport">PT Big Bird Transport</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3 p-3.5 bg-slate-50/60 rounded-xl border border-slate-200/70">
                                        <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                            C. Kontak & Kredensial Akses
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                    Email <span className="text-rose-500">*</span>
                                                </label>
                                                <input
                                                    type="email"
                                                    value={userForm.data.email}
                                                    onChange={(e) => userForm.setData('email', e.target.value)}
                                                    required
                                                    placeholder="driver@lalampah.id"
                                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-[#0C4A9E]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                    No. WhatsApp / HP
                                                </label>
                                                <input
                                                    type="text"
                                                    value={userForm.data.phone || ''}
                                                    onChange={(e) => userForm.setData('phone', e.target.value)}
                                                    placeholder="08123456789"
                                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-1 focus:ring-[#0C4A9E]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                    Password {editingUser && <span className="font-normal text-slate-400">(Opsional)</span>}
                                                    {!editingUser && <span className="text-rose-500">*</span>}
                                                </label>
                                                <input
                                                    type="password"
                                                    value={userForm.data.password}
                                                    onChange={(e) => userForm.setData('password', e.target.value)}
                                                    placeholder={editingUser ? 'Kosongkan jika tetap' : 'Min. 8 karakter'}
                                                    required={!editingUser}
                                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-[#0C4A9E]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                    Status Akun
                                                </label>
                                                <select
                                                    value={userForm.data.status || 'active'}
                                                    onChange={(e) => userForm.setData('status', e.target.value)}
                                                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-1 focus:ring-[#0C4A9E]"
                                                >
                                                    <option value="active">🟢 Aktif</option>
                                                    <option value="inactive">⚪ Nonaktif</option>
                                                    <option value="suspended">🔴 Cuti Tugas</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* FORM KHUSUS PETUGAS HALTE */}
                            {userForm.data.role === 'petugas' && (
                                <div className="space-y-4 animate-in fade-in duration-150">
                                    <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-xl flex items-start gap-3">
                                        <div className="text-xl">🏢</div>
                                        <div>
                                            <h4 className="text-xs font-bold text-emerald-800">
                                                Form Akun Petugas Halte / Verifikator
                                            </h4>
                                            <p className="text-[11px] text-slate-600 mt-0.5">
                                                Petugas bertugas memverifikasi tiket QR dan e-money serta memantau kedatangan bus di halte yang ditugaskan.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Nama Lengkap Petugas <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.name}
                                                onChange={(e) => userForm.setData('name', e.target.value)}
                                                required
                                                placeholder="e.g. Asep Saepudin"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                NIP Pegawai Petugas <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.nip || ''}
                                                onChange={(e) => userForm.setData('nip', e.target.value.toUpperCase())}
                                                required
                                                placeholder="e.g. PTG-3273-001"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono uppercase focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Halte Penugasan Verifikasi
                                            </label>
                                            <select
                                                value={userForm.data.stop_name || (stops[0]?.name || 'Halte Alun-Alun')}
                                                onChange={(e) => userForm.setData('stop_name', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white focus:ring-1 focus:ring-[#0C4A9E]"
                                            >
                                                {stops.map((s) => (
                                                    <option key={s.id} value={s.name}>
                                                        {s.name} ({s.code || 'Halte'})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Shift Jaga Halte
                                            </label>
                                            <select
                                                value={userForm.data.duty_shift || 'Shift Pagi (05:30 - 13:30 WIB)'}
                                                onChange={(e) => userForm.setData('duty_shift', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-1 focus:ring-[#0C4A9E]"
                                            >
                                                <option value="Shift Pagi (05:30 - 13:30 WIB)">Shift Pagi (05:30 - 13:30 WIB)</option>
                                                <option value="Shift Siang (13:00 - 21:00 WIB)">Shift Siang (13:00 - 21:00 WIB)</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Email <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="email"
                                                value={userForm.data.email}
                                                onChange={(e) => userForm.setData('email', e.target.value)}
                                                required
                                                placeholder="petugas@lalampah.id"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                No. WhatsApp / HP
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.phone || ''}
                                                onChange={(e) => userForm.setData('phone', e.target.value)}
                                                placeholder="08123456789"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Password {editingUser && <span className="font-normal text-slate-400">(Opsional)</span>}
                                                {!editingUser && <span className="text-rose-500">*</span>}
                                            </label>
                                            <input
                                                type="password"
                                                value={userForm.data.password}
                                                onChange={(e) => userForm.setData('password', e.target.value)}
                                                placeholder={editingUser ? 'Kosongkan jika tetap' : 'Min. 8 karakter'}
                                                required={!editingUser}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Status Akun
                                            </label>
                                            <select
                                                value={userForm.data.status || 'active'}
                                                onChange={(e) => userForm.setData('status', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-1 focus:ring-[#0C4A9E]"
                                            >
                                                <option value="active">🟢 Aktif</option>
                                                <option value="inactive">⚪ Nonaktif</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* FORM KHUSUS OPERATOR ARMADA */}
                            {userForm.data.role === 'operator' && (
                                <div className="space-y-4 animate-in fade-in duration-150">
                                    <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl flex items-start gap-3">
                                        <div className="text-xl">🚍</div>
                                        <div>
                                            <h4 className="text-xs font-bold text-[#0C4A9E]">
                                                Form Akun Operator Konsorsium Armada
                                            </h4>
                                            <p className="text-[11px] text-slate-600 mt-0.5">
                                                Akun operator memiliki wewenang memantau utilisasi armada, penjadwalan ritase, dan kelaikan bus (KIR).
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Nama PIC / Pengelola <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.name}
                                                onChange={(e) => userForm.setData('name', e.target.value)}
                                                required
                                                placeholder="e.g. Divisi Operasional DAMRI"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                NIP / ID Operator
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.nip || ''}
                                                onChange={(e) => userForm.setData('nip', e.target.value.toUpperCase())}
                                                placeholder="e.g. OPR-3273-001"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono uppercase focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Nama Badan Operator / Konsorsium
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.new_bus_operator || 'Perum DAMRI Bandung'}
                                                onChange={(e) => userForm.setData('new_bus_operator', e.target.value)}
                                                placeholder="e.g. Perum DAMRI Bandung"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Email <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="email"
                                                value={userForm.data.email}
                                                onChange={(e) => userForm.setData('email', e.target.value)}
                                                required
                                                placeholder="operator.damri@lalampah.id"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                No. WhatsApp / HP
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.phone || ''}
                                                onChange={(e) => userForm.setData('phone', e.target.value)}
                                                placeholder="08123456789"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Password {editingUser && <span className="font-normal text-slate-400">(Opsional)</span>}
                                                {!editingUser && <span className="text-rose-500">*</span>}
                                            </label>
                                            <input
                                                type="password"
                                                value={userForm.data.password}
                                                onChange={(e) => userForm.setData('password', e.target.value)}
                                                placeholder={editingUser ? 'Kosongkan jika tetap' : 'Min. 8 karakter'}
                                                required={!editingUser}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Status Akun
                                            </label>
                                            <select
                                                value={userForm.data.status || 'active'}
                                                onChange={(e) => userForm.setData('status', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-1 focus:ring-[#0C4A9E]"
                                            >
                                                <option value="active">🟢 Aktif</option>
                                                <option value="inactive">⚪ Nonaktif</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* FORM KHUSUS SUPERADMIN DISHUB */}
                            {userForm.data.role === 'superadmin' && (
                                <div className="space-y-4 animate-in fade-in duration-150">
                                    <div className="p-3 bg-purple-50/70 border border-purple-200/80 rounded-xl flex items-start gap-3">
                                        <div className="text-xl">🛡️</div>
                                        <div>
                                            <h4 className="text-xs font-bold text-purple-900">
                                                Form Akun Super Administrator (Dishub Bandung)
                                            </h4>
                                            <p className="text-[11px] text-purple-700 mt-0.5">
                                                Akses pusat kendali eksekutif untuk konfigurasi GIS rute koridor, audit forensik tiket, radar armada, dan RBAC pengguna.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Nama Lengkap Administrator <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.name}
                                                onChange={(e) => userForm.setData('name', e.target.value)}
                                                required
                                                placeholder="e.g. Admin Dishub Bandung"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                NIP Pegawai Negeri Sipil / Dishub
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.nip || ''}
                                                onChange={(e) => userForm.setData('nip', e.target.value.toUpperCase())}
                                                placeholder="e.g. 197508151998031002"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono uppercase focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Unit Kerja
                                            </label>
                                            <input
                                                type="text"
                                                readOnly
                                                value="Dinas Perhubungan Kota Bandung"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-slate-100 text-slate-600 font-medium"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Email <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="email"
                                                value={userForm.data.email}
                                                onChange={(e) => userForm.setData('email', e.target.value)}
                                                required
                                                placeholder="admin@dishub.bandung.go.id"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                No. WhatsApp / HP
                                            </label>
                                            <input
                                                type="text"
                                                value={userForm.data.phone || ''}
                                                onChange={(e) => userForm.setData('phone', e.target.value)}
                                                placeholder="08123456789"
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Password {editingUser && <span className="font-normal text-slate-400">(Opsional)</span>}
                                                {!editingUser && <span className="text-rose-500">*</span>}
                                            </label>
                                            <input
                                                type="password"
                                                value={userForm.data.password}
                                                onChange={(e) => userForm.setData('password', e.target.value)}
                                                placeholder={editingUser ? 'Kosongkan jika tetap' : 'Min. 8 karakter'}
                                                required={!editingUser}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-[#0C4A9E]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                                                Status Akun
                                            </label>
                                            <select
                                                value={userForm.data.status || 'active'}
                                                onChange={(e) => userForm.setData('status', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:ring-1 focus:ring-[#0C4A9E]"
                                            >
                                                <option value="active">🟢 Aktif</option>
                                                <option value="inactive">⚪ Nonaktif</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Modal Footer */}
                            <div className="pt-3.5 flex items-center justify-between border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsUserModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={userForm.processing}
                                    className="px-6 py-2 rounded-xl bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-bold shadow-md cursor-pointer transition-all flex items-center gap-1.5"
                                >
                                    {userForm.processing ? (
                                        <>
                                            <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            Menyimpan...
                                        </>
                                    ) : (
                                        <>
                                            💾 Simpan Data Pengguna
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL KAMPANYE PROMOSI APLIKASI (CTA) */}
            {isCampaignModalOpen && (
                <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto border border-slate-200">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50 to-white">
                            <div>
                                <h3 className="font-bold text-[#0D1B34] text-base">
                                    {campaignForm.data.id ? 'Edit Banner Kampanye Promosi' : '+ Tambah Banner Kampanye Baru'}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Pengaturan banner ajakan publik ("Ayo Naik Bus") di layar Rute aplikasi Android Lalampah
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsCampaignModalOpen(false)}
                                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-600 border border-slate-200 flex items-center justify-center text-sm font-bold cursor-pointer"
                            >
                                &times;
                            </button>
                        </div>

                        <form onSubmit={handleSaveCampaign} className="p-4 sm:p-6 space-y-4 text-xs">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-bold text-slate-700 uppercase mb-1">
                                        Badge Teks (Kuning)
                                    </label>
                                    <input
                                        type="text"
                                        value={campaignForm.data.badge_text}
                                        onChange={(e) => campaignForm.setData('badge_text', e.target.value)}
                                        required
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold focus:ring-2 focus:ring-[#0C4A9E]"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-slate-700 uppercase mb-1">
                                        Tag / Sub-Label
                                    </label>
                                    <input
                                        type="text"
                                        value={campaignForm.data.tag}
                                        onChange={(e) => campaignForm.setData('tag', e.target.value)}
                                        placeholder="e.g. mjt"
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium focus:ring-2 focus:ring-[#0C4A9E]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 uppercase mb-1">
                                    Judul Utama Banner
                                </label>
                                <input
                                    type="text"
                                    value={campaignForm.data.title}
                                    onChange={(e) => campaignForm.setData('title', e.target.value)}
                                    required
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-sm focus:ring-2 focus:ring-[#0C4A9E]"
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 uppercase mb-1">
                                    Deskripsi Singkat
                                </label>
                                <textarea
                                    rows="2"
                                    value={campaignForm.data.description}
                                    onChange={(e) => campaignForm.setData('description', e.target.value)}
                                    required
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0C4A9E]"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className="block font-bold text-slate-700 uppercase mb-1">
                                        Target Koridor
                                    </label>
                                    <select
                                        value={campaignForm.data.target_route_code}
                                        onChange={(e) => campaignForm.setData('target_route_code', e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold focus:ring-2 focus:ring-[#0C4A9E] bg-white"
                                    >
                                        {routes.map((r) => (
                                            <option key={r.id} value={r.code}>
                                                {r.code} - {r.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-bold text-slate-700 uppercase mb-1">
                                        Warna Gradien Awal
                                    </label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="color"
                                            value={campaignForm.data.bg_color_start}
                                            onChange={(e) => campaignForm.setData('bg_color_start', e.target.value)}
                                            className="w-8 h-8 rounded-lg cursor-pointer border-0 p-0"
                                        />
                                        <input
                                            type="text"
                                            value={campaignForm.data.bg_color_start}
                                            onChange={(e) => campaignForm.setData('bg_color_start', e.target.value)}
                                            className="w-full px-2 py-1.5 font-mono text-xs rounded-lg border border-slate-200"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block font-bold text-slate-700 uppercase mb-1">
                                        Warna Gradien Akhir
                                    </label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="color"
                                            value={campaignForm.data.bg_color_end}
                                            onChange={(e) => campaignForm.setData('bg_color_end', e.target.value)}
                                            className="w-8 h-8 rounded-lg cursor-pointer border-0 p-0"
                                        />
                                        <input
                                            type="text"
                                            value={campaignForm.data.bg_color_end}
                                            onChange={(e) => campaignForm.setData('bg_color_end', e.target.value)}
                                            className="w-full px-2 py-1.5 font-mono text-xs rounded-lg border border-slate-200"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsCampaignModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={campaignForm.processing}
                                    className="px-5 py-2.5 rounded-xl bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-bold shadow-md transition-all disabled:opacity-50 cursor-pointer"
                                >
                                    {campaignForm.processing ? 'Menyimpan...' : (campaignForm.data.id ? 'Simpan Perubahan Banner' : '+ Terbitkan Banner Baru')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 1 BARCODE 1 UNIT BIS (QRIS PEMBAYARAN RESMI PER UNIT BIS) */}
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
                        <div id="print-bus-qris-card" className="border-2 border-slate-800 rounded-2xl p-4 bg-white text-center space-y-3 shadow-md">
                            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                                <div className="text-left">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">DISHUB KOTA BANDUNG</span>
                                    <span className="text-xs font-black text-[#0C4A9E]">LALAMPAH TRANSIT PAY</span>
                                </div>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">1 BIS 1 BARCODE</span>
                            </div>

                            <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200 text-center space-y-1">
                                <p className="text-xs font-bold text-slate-800">{selectedBusQr.operator_name || 'PT. Trans Metro Bandung'}</p>
                                <p className="text-sm font-black font-mono text-[#0C4A9E]">Unit: {selectedBusQr.plate_number}</p>
                                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-900">
                                    <span>{selectedBusQr.route?.origin || 'Pemberangkatan'}</span>
                                    <span className="text-[#0C4A9E] font-black">&rarr;</span>
                                    <span>{selectedBusQr.route?.destination || 'Terminus'}</span>
                                </div>
                                <p className="text-[10px] text-slate-500">
                                    Koridor: {selectedBusQr.route?.code} ({selectedBusQr.route?.name || 'Trayek Resmi'})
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
                                    const printContent = document.getElementById('print-bus-qris-card');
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
