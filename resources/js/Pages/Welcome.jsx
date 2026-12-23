import ApplicationLogo from '@/Components/ApplicationLogo';
import RealTimeTransitMap from '@/Components/RealTimeTransitMap';
import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

const SECTION_THEMES = {
    'cari-rute': {
        name: 'Cari Perjalanan',
        accentColor: '#0C4A9E',
        activePill: 'bg-[#E8F1FC] text-[#0C4A9E] font-extrabold shadow-xs ring-1 ring-[#0C4A9E]/30',
        accentBar: 'bg-[#0C4A9E]',
        headerBg: 'bg-[#E8F1FC]/40',
    },
    'koridor': {
        name: 'Koridor & Jadwal',
        accentColor: '#1EA75A',
        activePill: 'bg-[#E8F7EE] text-[#168346] font-extrabold shadow-xs ring-1 ring-[#1EA75A]/35',
        accentBar: 'bg-[#1EA75A]',
        headerBg: 'bg-[#E8F7EE]/40',
    },
    'peta': {
        name: 'Peta Transit',
        accentColor: '#0C4A9E',
        activePill: 'bg-[#E8F1FC] text-[#093570] font-extrabold shadow-xs ring-1 ring-[#0C4A9E]/30',
        accentBar: 'bg-[#0C4A9E]',
        headerBg: 'bg-[#E8F1FC]/40',
    },
    'tarif': {
        name: 'Panduan Tarif',
        accentColor: '#F59E0B',
        activePill: 'bg-[#FEF3C7] text-[#92400E] font-extrabold shadow-xs ring-1 ring-[#F59E0B]/40',
        accentBar: 'bg-[#F59E0B]',
        headerBg: 'bg-[#FEF3C7]/35',
    },
    'berita': {
        name: 'Berita Dishub',
        accentColor: '#0C4A9E',
        activePill: 'bg-[#E8F1FC] text-[#0C4A9E] font-extrabold shadow-xs ring-1 ring-[#0C4A9E]/30',
        accentBar: 'bg-[#0C4A9E]',
        headerBg: 'bg-[#E8F1FC]/40',
    },
    'aplikasi': {
        name: 'Aplikasi Mobile',
        accentColor: '#0D1B34',
        activePill: 'bg-[#0D1B34] text-white font-extrabold shadow-xs ring-1 ring-[#0D1B34]',
        accentBar: 'bg-[#0D1B34]',
        headerBg: 'bg-slate-50/60',
    },
};

const NAV_ITEMS = [
    { id: 'cari-rute', label: 'Cari Perjalanan' },
    { id: 'koridor', label: 'Koridor & Jadwal' },
    { id: 'peta', label: 'Peta Transit' },
    { id: 'tarif', label: 'Panduan Tarif' },
    { id: 'berita', label: 'Berita Dishub' },
    { id: 'aplikasi', label: 'Aplikasi Mobile' },
];

export default function Welcome({ auth, routes = [], stops = [], buses = [], news = [], stats = {} }) {
    const pageProps = usePage().props;
    const user = auth?.user || pageProps?.auth?.user;

    // 1. DYNAMIC ORIGIN & DESTINATION LOCATIONS (From Database Routes & Bus Stops)
    const dynamicOrigins = useMemo(() => {
        const set = new Set();
        // Priority 1: Terminals & Origins from transit_routes table
        routes.forEach((r) => {
            if (r.origin) set.add(r.origin);
        });
        // Priority 2: Halte stops from bus_stops table
        stops.forEach((s) => {
            if (s.name) set.add(s.name);
        });
        // Fallback default if database is empty
        if (set.size === 0) {
            return ['Terminal Cibiru', 'Terminal Leuwipanjang', 'Terminal Cicaheum', 'Halte Alun-Alun Bandung', 'Terminal Ledeng', 'Terminal Antapani'];
        }
        return Array.from(set);
    }, [routes, stops]);

    const dynamicDestinations = useMemo(() => {
        const set = new Set();
        // Priority 1: Terminals & Destinations from transit_routes table
        routes.forEach((r) => {
            if (r.destination) set.add(r.destination);
        });
        // Priority 2: Halte stops from bus_stops table
        stops.forEach((s) => {
            if (s.name) set.add(s.name);
        });
        // Fallback default if database is empty
        if (set.size === 0) {
            return ['Terminal Elang', 'Simpang Dago', 'Halte Rajawali', 'Stasiun KA Bandung (Hall)', 'Halte Alun-Alun Bandung'];
        }
        return Array.from(set);
    }, [routes, stops]);

    // 2. DYNAMIC QUICK TAGS (From Database Routes)
    const quickRouteTags = useMemo(() => {
        if (!routes.length) {
            return [
                { o: 'Terminal Cibiru', d: 'Terminal Elang', code: 'TMB-01' },
                { o: 'Terminal Leuwipanjang', d: 'Simpang Dago', code: 'TMP-04D' },
                { o: 'Terminal Cicaheum', d: 'Halte Rajawali', code: 'TMB-02' },
            ];
        }
        return routes.slice(0, 5).map((r) => ({
            o: r.origin,
            d: r.destination,
            code: r.code,
        }));
    }, [routes]);

    // Interactive route search state initialized dynamically
    const [selectedOrigin, setSelectedOrigin] = useState(dynamicOrigins[0] || 'Terminal Cibiru');
    const [selectedDestination, setSelectedDestination] = useState(
        dynamicDestinations.length > 1 ? dynamicDestinations[1] : dynamicDestinations[0] || 'Terminal Elang'
    );
    const [activeCorridorTab, setActiveCorridorTab] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedRouteId, setExpandedRouteId] = useState(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [activeSection, setActiveSection] = useState('');

    const handleSwapLocations = () => {
        const temp = selectedOrigin;
        setSelectedOrigin(selectedDestination);
        setSelectedDestination(temp);
    };

    // Dynamic Scrollspy to detect active section in viewport
    useEffect(() => {
        const sectionIds = ['cari-rute', 'koridor', 'peta', 'tarif', 'berita', 'aplikasi'];

        const handleScroll = () => {
            const scrollPosition = window.scrollY + 160;

            if (window.scrollY < 180) {
                setActiveSection('');
                return;
            }

            for (let i = sectionIds.length - 1; i >= 0; i--) {
                const el = document.getElementById(sectionIds[i]);
                if (el) {
                    const top = el.offsetTop;
                    if (scrollPosition >= top) {
                        setActiveSection(sectionIds[i]);
                        return;
                    }
                }
            }
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Known Bandung Transit Hubs GPS & Metadata Dictionary
    const KNOWN_BANDUNG_HUBS = {
        'Terminal Cibiru': {
            lat: -6.926123,
            lng: 107.715345,
            type: 'Terminal Tipe A / Simpul Utama',
            address: 'Jl. Raya Soekarno-Hatta / Bundaran Cibiru',
            description: 'Simpul transit pintu gerbang timur Kota Bandung, titik awal koridor TMB 1 menuju Terminal Elang.',
        },
        'Terminal Elang': {
            lat: -6.914567,
            lng: 107.568912,
            type: 'Terminal Tipe A / Simpul Utama',
            address: 'Jl. Elang Raya, Dunguscariang, Kec. Andir',
            description: 'Simpul transit pintu barat Kota Bandung, titik terminus koridor TMB 1 dan integrasi angkutan barat.',
        },
        'Terminal Leuwipanjang': {
            lat: -6.946321,
            lng: 107.594231,
            type: 'Terminal Tipe A / Simpul Utama',
            address: 'Jl. Soekarno-Hatta No. 205, Situsaeur, Bojongloa Kidul',
            description: 'Terminal Bus Tipe A terbesar di selatan Bandung, hub integrasi bus AKAP, AKDP & TMP Koridor 4.',
        },
        'Dago Atas': {
            lat: -6.866700,
            lng: 107.621400,
            type: 'Titik Transit Koridor',
            address: 'Jl. Ir. H. Juanda (Dago Atas / Curug Dago)',
            description: 'Titik terminus koridor utara Bandung, melayani mobilitas warga, mahasiswa, dan wisatawan Dago.',
        },
        'Terminal Cicaheum': {
            lat: -6.903120,
            lng: 107.656789,
            type: 'Terminal Tipe A / Simpul Utama',
            address: 'Jl. Jend. A. Yani No. 900, Cicaheum, Kiaracondong',
            description: 'Terminal Tipe A bagian timur Bandung, pangkal utama Koridor TMB 2 menuju Cibeureum.',
        },
        'Cibeureum': {
            lat: -6.921980,
            lng: 107.565120,
            type: 'Titik Transit Koridor',
            address: 'Jl. Jend. Sudirman / Batas Kota Cibeureum - Cimahi',
            description: 'Simpul transit perbatasan barat Bandung - Cimahi yang melayani Koridor TMB-02 dan TMP-02D.',
        },
        'Alun-Alun Bandung': {
            lat: -6.921865,
            lng: 107.606978,
            type: 'Hub Pusat Kota & Integrasi Multimoda',
            address: 'Jl. Asia Afrika / Alun-Alun, Regol',
            description: 'Jantung transportasi pusat Kota Bandung yang menghubungkan seluruh koridor utama angkutan umum.',
        },
        'Terminal Antapani': {
            lat: -6.914000,
            lng: 107.662000,
            type: 'Terminal Tipe B / Transit Wilayah',
            address: 'Jl. Terusan Jakarta, Antapani Tengah',
            description: 'Simpul transit pemukiman timur Bandung, titik awal keberangkatan Koridor TMB-05.',
        },
        'Stasiun Hall Bandung': {
            lat: -6.914700,
            lng: 107.602500,
            type: 'Simpul Multimoda Kereta & Bus',
            address: 'Jl. Stasiun Barat / Jl. Kebon Kawung',
            description: 'Integrasi multimoda vital dengan Kereta Cepat Whoosh feeder dan layanan KAI Commuter Line.',
        },
    };

    // 3. DYNAMIC TRANSIT HUBS & INTEGRATION POINTS (Aggregated from database with precise GPS)
    const dynamicTransitHubs = useMemo(() => {
        const hubMap = new Map();

        // Step A: Aggregate from routes (origins & destinations)
        routes.forEach((r) => {
            [r.origin, r.destination].forEach((loc) => {
                if (!loc) return;
                const info = KNOWN_BANDUNG_HUBS[loc] || {};
                if (!hubMap.has(loc)) {
                    hubMap.set(loc, {
                        name: loc,
                        latitude: info.lat || null,
                        longitude: info.lng || null,
                        type: info.type || (loc.toLowerCase().includes('terminal') ? 'Terminal Tipe A / Simpul Utama' : 'Titik Transit Koridor'),
                        address: info.address || `Kawasan ${loc}, Kota Bandung`,
                        connectingRoutes: new Set(),
                        hasShelter: true,
                        description: info.description || `Titik transit penting di Kota Bandung yang terhubung dengan layanan angkutan umum resmi.`,
                    });
                }
                if (r.code) hubMap.get(loc).connectingRoutes.add(r.code);
            });
        });

        // Step B: Aggregate from bus_stops table
        stops.forEach((s) => {
            const name = s.name;
            if (!name) return;
            const cleanName = name.replace(/^Halte\s+/i, '').trim();

            // Check if matching an existing route origin/destination
            let existingKey = null;
            for (const key of hubMap.keys()) {
                if (key.toLowerCase().includes(cleanName.toLowerCase()) || cleanName.toLowerCase().includes(key.toLowerCase())) {
                    existingKey = key;
                    break;
                }
            }

            if (existingKey) {
                const existing = hubMap.get(existingKey);
                if (!existing.latitude && s.latitude) existing.latitude = Number(s.latitude);
                if (!existing.longitude && s.longitude) existing.longitude = Number(s.longitude);
                if (s.route?.code) existing.connectingRoutes.add(s.route.code);
            } else if (!hubMap.has(name)) {
                const info = KNOWN_BANDUNG_HUBS[name] || {};
                hubMap.set(name, {
                    name: name,
                    latitude: s.latitude ? Number(s.latitude) : info.lat || null,
                    longitude: s.longitude ? Number(s.longitude) : info.lng || null,
                    type: info.type || (s.has_shelter ? 'Halte Terintegrasi (Shelter)' : 'Titik Pemberhentian Bus'),
                    address: info.address || (s.latitude && s.longitude
                        ? `Koordinat GPS: ${Number(s.latitude).toFixed(4)}, ${Number(s.longitude).toFixed(4)}`
                        : `Wilayah Kota Bandung`),
                    connectingRoutes: new Set(),
                    hasShelter: s.has_shelter,
                    description: info.description || `Halte penumpang yang terdaftar di sistem Dishub Kota Bandung.`,
                });
                if (s.route?.code) {
                    hubMap.get(name).connectingRoutes.add(s.route.code);
                }
            }
        });

        const list = Array.from(hubMap.values()).map((h) => ({
            ...h,
            connectingRoutes: Array.from(h.connectingRoutes),
        }));

        // Sort: Prioritize known key terminals first in consistent official order
        const priorityOrder = [
            'Terminal Cibiru',
            'Terminal Elang',
            'Terminal Leuwipanjang',
            'Dago Atas',
            'Terminal Cicaheum',
            'Cibeureum',
            'Alun-Alun Bandung',
            'Terminal Antapani',
            'Stasiun Hall Bandung',
        ];

        list.sort((a, b) => {
            const idxA = priorityOrder.indexOf(a.name);
            const idxB = priorityOrder.indexOf(b.name);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return b.connectingRoutes.length - a.connectingRoutes.length;
        });

        if (list.length === 0) {
            return [
                {
                    name: 'Alun-Alun Bandung',
                    latitude: -6.921865,
                    longitude: 107.606978,
                    type: 'Hub Pusat Kota & Integrasi Multimoda',
                    address: 'Jl. Asia Afrika / Jl. Dalem Kaum, Bandung',
                    connectingRoutes: ['TMB-01', 'TMP-04D'],
                    description: 'Titik temu utama jantung kota Bandung yang menghubungkan koridor timur-barat dan utara-selatan.',
                },
            ];
        }

        return list.slice(0, 6);
    }, [routes, stops]);

    const [selectedHub, setSelectedHub] = useState(dynamicTransitHubs[0]?.name || 'Alun-Alun Bandung');

    // Filter routes by tab and search (Matches corridor name, code, origin, destination, or any stop name inside!)
    const filteredRoutes = useMemo(() => {
        return routes.filter((corridor) => {
            const matchesTab =
                activeCorridorTab === 'all' ||
                (activeCorridorTab === 'tmb' && (corridor.service_type?.includes('Trans Metro Bandung') || corridor.code?.startsWith('TMB'))) ||
                (activeCorridorTab === 'tmp' && (corridor.service_type?.includes('Trans Metro Pasundan') || corridor.code?.startsWith('TMP'))) ||
                (activeCorridorTab === 'damri' && corridor.service_type?.includes('DAMRI'));

            const q = searchQuery.toLowerCase().trim();
            if (!q) return matchesTab;

            const stopNamesMatch = (corridor.stops || []).some((s) => s.name?.toLowerCase().includes(q));

            const matchesQuery =
                corridor.code?.toLowerCase().includes(q) ||
                corridor.name?.toLowerCase().includes(q) ||
                corridor.origin?.toLowerCase().includes(q) ||
                corridor.destination?.toLowerCase().includes(q) ||
                stopNamesMatch;

            return matchesTab && matchesQuery;
        });
    }, [routes, activeCorridorTab, searchQuery]);

    // Recommended corridor based dynamically on selected origin and destination
    const recommendedCorridor = useMemo(() => {
        if (!routes.length) return null;
        const o = selectedOrigin.toLowerCase().trim();
        const d = selectedDestination.toLowerCase().trim();

        // 1. Direct origin/destination match
        const directMatch = routes.find(
            (r) =>
                (r.origin?.toLowerCase().includes(o) && r.destination?.toLowerCase().includes(d)) ||
                (r.origin?.toLowerCase().includes(d) && r.destination?.toLowerCase().includes(o))
        );
        if (directMatch) return directMatch;

        // 2. Stop-based match (intermediate halte)
        const stopMatch = routes.find((r) => {
            const stopNames = (r.stops || []).map((s) => s.name?.toLowerCase() || '');
            const hasO = r.origin?.toLowerCase().includes(o) || stopNames.some((s) => s.includes(o));
            const hasD = r.destination?.toLowerCase().includes(d) || stopNames.some((s) => s.includes(d));
            return hasO && hasD;
        });
        if (stopMatch) return stopMatch;

        // 3. Partial name match
        const nameMatch = routes.find((r) => r.name?.toLowerCase().includes(o) || r.name?.toLowerCase().includes(d));
        return nameMatch || routes[0];
    }, [routes, selectedOrigin, selectedDestination]);

    const activeHubData = dynamicTransitHubs.find((h) => h.name === selectedHub) || dynamicTransitHubs[0];

    // Distance calculation helper (Haversine in KM)
    const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
        const R = 6371;
        const dLat = (lat2 - lat1) * (Math.PI / 180);
        const dLon = (lon2 - lon1) * (Math.PI / 180);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    };

    // 4. Halte Terdekat di Sekitar Simpul yang Dipilih (Real-time distance + GMaps Directions)
    const nearbyStops = useMemo(() => {
        if (!activeHubData?.latitude || !activeHubData?.longitude || !stops.length) return [];
        const hubLat = Number(activeHubData.latitude);
        const hubLng = Number(activeHubData.longitude);

        const mapped = stops
            .filter((s) => s.latitude && s.longitude)
            .map((s) => {
                const sLat = Number(s.latitude);
                const sLng = Number(s.longitude);
                const dist = calculateDistanceKm(hubLat, hubLng, sLat, sLng);
                return {
                    ...s,
                    distanceKm: dist,
                    distanceMeters: Math.round(dist * 1000),
                    walkMinutes: Math.max(1, Math.round(dist * 12)),
                };
            });

        mapped.sort((a, b) => a.distanceKm - b.distanceKm);

        // Filter unique stop names, take top 4
        const unique = [];
        const seen = new Set();
        for (const item of mapped) {
            if (!seen.has(item.name)) {
                seen.add(item.name);
                unique.push(item);
            }
            if (unique.length >= 4) break;
        }
        return unique;
    }, [activeHubData, stops]);

    // 5. Console View State: 'trayek' (Default, Jurusan Bus) vs 'simpul' (Terminal/Halte)
    const [transitConsoleView, setTransitConsoleView] = useState('trayek');
    const [selectedRouteCode, setSelectedRouteCode] = useState(routes[0]?.code || 'TMB-01');
    const activeRouteData = routes.find((r) => r.code === selectedRouteCode) || routes[0];

    const routeStops = useMemo(() => {
        if (!activeRouteData) return [];
        const rStops = activeRouteData.stops || stops.filter((s) => s.transit_route_id === activeRouteData.id);
        return [...rStops].sort((a, b) => (a.sequence_order || 0) - (b.sequence_order || 0));
    }, [activeRouteData, stops]);

    return (
        <>
            <Head title="Lalampah - Portal Transportasi Publik Kota Bandung" />

            <div className="min-h-screen bg-white text-slate-800 font-sans selection:bg-[#0C4A9E] selection:text-white antialiased">
                {/* 1. TOP GOVERNMENT IDENTITY BAR */}
                <div className="bg-slate-900 text-slate-200 text-[11px] py-1.5 px-4 border-b border-slate-800">
                    <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2">
                            <img
                                src="/images/dishub_logo.jpg"
                                alt="Dishub Bandung"
                                className="w-4 h-4 rounded-full object-cover border border-slate-600"
                            />
                            <span className="font-semibold tracking-wide text-white">
                                PEMERINTAH KOTA BANDUNG • DINAS PERHUBUNGAN
                            </span>
                            <span className="hidden md:inline text-slate-400">|</span>
                            <span className="hidden md:inline text-slate-300">
                                Layanan Lacak Mobilitas Pangangkutan Harian (Lalampah)
                            </span>
                        </div>
                        <div className="flex items-center gap-4 text-slate-300">
                            <span className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-[#1EA75A] animate-pulse" />
                                <span>Status Sistem: <strong>Normal Operasional</strong></span>
                            </span>
                            <span className="hidden sm:inline">Call Center Dishub: <strong>(022) 522-0749</strong></span>
                        </div>
                    </div>
                </div>

                {/* 2. MAIN HEADER & NAVIGATION (RESPONSIVE) */}
                <header
                    className={`sticky top-0 z-40 backdrop-blur-md border-b transition-colors duration-300 ${
                        activeSection && SECTION_THEMES[activeSection]
                            ? `bg-white/95 ${SECTION_THEMES[activeSection].headerBg} border-slate-200`
                            : 'bg-white/95 border-slate-200'
                    }`}
                >
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                        <Link href="/" className="flex items-center gap-3">
                            <ApplicationLogo variant="horizontal" className="h-9 w-auto" />
                        </Link>

                        <nav className="hidden lg:flex items-center gap-1.5 xl:gap-2.5 text-xs font-bold">
                            {NAV_ITEMS.map((item) => {
                                const isActive = activeSection === item.id;
                                const theme = SECTION_THEMES[item.id];
                                return (
                                    <a
                                        key={item.id}
                                        href={`#${item.id}`}
                                        className={`transition-all duration-200 px-3 py-1.5 rounded-full ${
                                            isActive
                                                ? theme.activePill
                                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                                        }`}
                                    >
                                        {item.label}
                                    </a>
                                );
                            })}
                        </nav>

                        <div className="flex items-center gap-2 sm:gap-3">
                            {user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-lg bg-[#0C4A9E] hover:bg-[#093570] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 sm:gap-2"
                                >
                                    <span>Pusat Kendali</span>
                                    <span>→</span>
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="px-2.5 sm:px-4 py-2 rounded-lg text-xs font-bold text-slate-700 hover:text-[#0C4A9E] hover:bg-slate-100 transition-colors"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="hidden sm:inline-block px-4 py-2 rounded-lg bg-[#0C4A9E] hover:bg-[#093570] text-white text-xs font-bold transition-colors shadow-xs"
                                    >
                                        Daftar Akun
                                    </Link>
                                </>
                            )}

                            {/* Mobile Hamburger Toggle */}
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                aria-label="Menu Navigasi"
                            >
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    {mobileMenuOpen ? (
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    ) : (
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                    )}
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Mobile Navigation Drawer */}
                    {mobileMenuOpen && (
                        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 shadow-lg animate-in slide-in-from-top-2 duration-150">
                            <nav className="flex flex-col space-y-1 text-sm font-bold text-slate-700">
                                {NAV_ITEMS.map((item) => {
                                    const isActive = activeSection === item.id;
                                    const theme = SECTION_THEMES[item.id];
                                    return (
                                        <a
                                            key={item.id}
                                            href={`#${item.id}`}
                                            onClick={() => setMobileMenuOpen(false)}
                                            className={`px-3 py-2 rounded-lg transition-colors ${
                                                isActive
                                                    ? theme.activePill
                                                    : 'hover:bg-slate-50 hover:text-[#0C4A9E]'
                                            }`}
                                        >
                                            {item.label}
                                        </a>
                                    );
                                })}
                            </nav>

                            {!user && (
                                <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                                    <Link
                                        href={route('login')}
                                        className="w-full text-center py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                    >
                                        Masuk Petugas / Komuter
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="w-full text-center py-2.5 rounded-xl bg-[#0C4A9E] text-white text-xs font-bold hover:bg-[#093570] shadow-xs"
                                    >
                                        Daftar Akun Baru
                                    </Link>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Dynamic Section Accent Indicator Bar */}
                    <div
                        className={`h-[3px] w-full transition-all duration-300 ${
                            activeSection && SECTION_THEMES[activeSection]
                                ? SECTION_THEMES[activeSection].accentBar
                                : 'bg-transparent'
                        }`}
                    />
                </header>

                {/* 3. HERO SECTION - AUTHENTIC BANDUNG PUBLIC TRANSIT (Aligned with Lalampah App Palette) */}
                <section className="relative bg-gradient-to-br from-[#E8F1FC]/80 via-white to-[#E8F7EE]/60 border-b border-[#E5E7EB] py-10 lg:py-16 scroll-mt-20 overflow-hidden" id="cari-rute">
                    {/* Subtle Bandung Megamendung & Brand Ambient Gradients */}
                    <img
                        src="/images/batik_megamendung_lineart.png"
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none select-none absolute -top-12 -right-16 w-[520px] opacity-[0.045] -z-0"
                    />
                    <div className="absolute -top-24 left-1/4 w-[420px] h-[420px] bg-[#0C4A9E]/10 rounded-full blur-3xl pointer-events-none -z-0" />
                    <div className="absolute -bottom-24 right-12 w-96 h-96 bg-[#1EA75A]/10 rounded-full blur-3xl pointer-events-none -z-0" />

                    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                            {/* Left Column: Authentic Transit Planner */}
                            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                                <div className="space-y-4">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#0C4A9E]/20 shadow-xs text-[11px] font-bold text-[#0C4A9E]">
                                            <span className="relative flex h-2 w-2">
                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1EA75A] opacity-75" />
                                                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1EA75A]" />
                                            </span>
                                            <span>BANDUNG SMART MOBILITY</span>
                                            <span className="text-slate-300">•</span>
                                            <span className="text-[#6B7280] font-semibold">Dishub Kota Bandung</span>
                                        </div>
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-[11px] font-semibold text-[#15803D] shadow-2xs">
                                            <svg className="w-3.5 h-3.5 text-[#1EA75A]" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
                                            </svg>
                                            Wargi Tatar Sunda
                                        </span>
                                    </div>

                                    <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-black text-[#0D1B34] tracking-tight leading-[1.1]">
                                        Jadwal, Rute & Posisi Bus{' '}
                                        <span className="relative inline-block text-transparent bg-clip-text bg-gradient-to-r from-[#0C4A9E] via-[#1EA75A] to-[#0C4A9E]">
                                            Real-Time
                                            <span className="absolute left-0 -bottom-1 w-full h-1.5 rounded-full bg-gradient-to-r from-[#0C4A9E]/35 via-[#1EA75A]/45 to-[#F59E0B]/45" />
                                        </span>{' '}
                                        Kota Bandung
                                    </h1>

                                    <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed max-w-2xl">
                                        Pantau pergerakan armada bus <strong className="text-[#0D1B34]">Trans Metro Bandung (TMB)</strong>, <strong className="text-[#0D1B34]">Trans Metro Pasundan (TMP)</strong>, dan <strong className="text-[#0D1B34]">DAMRI</strong> secara presisi dengan telemetri GPS terpadu satu pintu.
                                    </p>

                                    <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs font-semibold">
                                        <span className="inline-flex items-center gap-1.5 bg-[#E8F7EE] text-[#168346] px-3 py-1.5 rounded-lg border border-[#1EA75A]/25 shadow-2xs">
                                            <svg className="w-3.5 h-3.5 text-[#1EA75A]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                            </svg>
                                            GPS Refresh 5s
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 bg-[#E8F1FC] text-[#093570] px-3 py-1.5 rounded-lg border border-[#0C4A9E]/20 shadow-2xs">
                                            <svg className="w-3.5 h-3.5 text-[#0C4A9E]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                            </svg>
                                            Integrasi QRIS & E-Money
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 bg-[#FEF3C7]/75 text-[#92400E] px-3 py-1.5 rounded-lg border border-[#F59E0B]/30 shadow-2xs">
                                            <svg className="w-3.5 h-3.5 text-[#F59E0B]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                            </svg>
                                            Seluruh Halte & Koridor
                                        </span>
                                    </div>
                                </div>

                                {/* REAL TRANSIT TRIP FINDER TOOL */}
                                <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 sm:p-6 shadow-xl shadow-[#0C4A9E]/5 space-y-4">
                                    <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-lg bg-[#E8F1FC] text-[#0C4A9E] flex items-center justify-center">
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                                </svg>
                                            </div>
                                            <div>
                                                <span className="block text-xs font-black uppercase tracking-wider text-[#0D1B34]">
                                                    Cari Perjalanan & Rute Transit
                                                </span>
                                                <span className="block text-[10px] text-[#6B7280] font-medium">
                                                    Pilih halte asal & tujuan untuk rekomendasi koridor tercepat
                                                </span>
                                            </div>
                                        </div>
                                        <span className="text-[11px] font-bold text-[#168346] bg-[#E8F7EE] px-3 py-1 rounded-full border border-[#1EA75A]/30">
                                            Tarif Terintegrasi
                                        </span>
                                    </div>

                                    {/* Origin & Destination with Swap button */}
                                    <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-center">
                                        <div className="relative">
                                            <label className="flex items-center gap-1.5 text-xs font-bold text-[#0D1B34] mb-1.5">
                                                <span className="w-2.5 h-2.5 rounded-full bg-[#1EA75A] ring-4 ring-[#1EA75A]/15 shrink-0" />
                                                <span>Titik Berangkat / Halte Asal</span>
                                            </label>
                                            <div className="relative">
                                                <select
                                                    value={selectedOrigin}
                                                    onChange={(e) => setSelectedOrigin(e.target.value)}
                                                    className="w-full text-xs font-semibold text-[#0D1B34] rounded-xl border-[#E5E7EB] focus:border-[#0C4A9E] focus:ring-2 focus:ring-[#0C4A9E]/20 bg-[#F9FAFB] hover:bg-white py-3 pl-3.5 pr-8 transition-all shadow-2xs"
                                                >
                                                    {dynamicOrigins.map((orig, idx) => (
                                                        <option key={idx} value={orig}>
                                                            {orig}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        {/* Swap Button */}
                                        <div className="hidden sm:flex absolute left-1/2 -translate-x-1/2 top-7 z-10">
                                            <button
                                                type="button"
                                                onClick={handleSwapLocations}
                                                title="Tukar Asal dan Tujuan"
                                                className="w-9 h-9 rounded-full bg-white border-2 border-[#E5E7EB] shadow-md hover:shadow-lg hover:border-[#0C4A9E] text-[#6B7280] hover:text-[#0C4A9E] flex items-center justify-center transition-all duration-200 hover:rotate-180"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                                                </svg>
                                            </button>
                                        </div>

                                        <div>
                                            <label className="flex items-center gap-1.5 text-xs font-bold text-[#0D1B34] mb-1.5">
                                                <span className="w-2.5 h-2.5 rounded-full bg-[#E53935] ring-4 ring-[#E53935]/15 shrink-0" />
                                                <span>Tujuan / Halte Kedatangan</span>
                                            </label>
                                            <div className="relative">
                                                <select
                                                    value={selectedDestination}
                                                    onChange={(e) => setSelectedDestination(e.target.value)}
                                                    className="w-full text-xs font-semibold text-[#0D1B34] rounded-xl border-[#E5E7EB] focus:border-[#0C4A9E] focus:ring-2 focus:ring-[#0C4A9E]/20 bg-[#F9FAFB] hover:bg-white py-3 pl-3.5 pr-8 transition-all shadow-2xs"
                                                >
                                                    {dynamicDestinations.map((dest, idx) => (
                                                        <option key={idx} value={dest}>
                                                            {dest}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Quick Selection Tags */}
                                    <div className="space-y-2 pt-1">
                                        <div className="flex items-center justify-between text-[11px]">
                                            <span className="font-bold text-[#6B7280]">Rute Favorit Warga Bandung:</span>
                                            <span className="text-[#9CA3AF]">Klik untuk pilih rute</span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {quickRouteTags.map((item, idx) => {
                                                const isSelected = selectedOrigin === item.o && selectedDestination === item.d;
                                                return (
                                                    <button
                                                        key={idx}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedOrigin(item.o);
                                                            setSelectedDestination(item.d);
                                                        }}
                                                        className={`text-[11px] px-3 py-1.5 rounded-lg font-semibold transition-all duration-150 flex items-center gap-1.5 ${
                                                            isSelected
                                                                ? 'bg-[#0C4A9E] text-white shadow-sm ring-2 ring-[#0C4A9E]/20'
                                                                : 'bg-[#F9FAFB] hover:bg-[#E8F1FC] text-[#0D1B34] hover:text-[#0C4A9E] border border-[#E5E7EB]'
                                                        }`}
                                                    >
                                                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-black ${isSelected ? 'bg-white/20 text-white' : 'bg-white text-[#0C4A9E] border border-[#E5E7EB]'}`}>
                                                            {item.code}
                                                        </span>
                                                        <span>{item.o} ➔ {item.d}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Recommended Result Box (Lalampah Navy-Blue Banner + Transit Green CTA) */}
                                    {recommendedCorridor && (
                                        <div className="relative mt-3 p-4 sm:p-4.5 rounded-xl bg-gradient-to-r from-[#0D1B34] via-[#0C4A9E] to-[#093570] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg shadow-[#0C4A9E]/15 overflow-hidden">
                                            <div
                                                className="absolute left-0 top-0 bottom-0 w-1.5"
                                                style={{ backgroundColor: recommendedCorridor.color_hex || '#1EA75A' }}
                                            />
                                            <div className="space-y-1.5 pl-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span
                                                        className="px-2.5 py-1 rounded-md text-[11px] font-black text-white shadow-xs ring-1 ring-white/25"
                                                        style={{ backgroundColor: recommendedCorridor.color_hex || '#1EA75A' }}
                                                    >
                                                        {recommendedCorridor.code}
                                                    </span>
                                                    <span className="text-xs sm:text-sm font-extrabold text-white">
                                                        {recommendedCorridor.name}
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#1EA75A]/25 text-[#4ADE80] border border-[#1EA75A]/40">
                                                        ● Beroperasi
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-blue-100/90 flex flex-wrap items-center gap-1.5">
                                                    <span>Rute:</span>
                                                    <strong className="text-white">{recommendedCorridor.origin}</strong>
                                                    <span className="text-[#F59E0B]">➔</span>
                                                    <strong className="text-white">{recommendedCorridor.destination}</strong>
                                                    <span className="text-blue-300/60">•</span>
                                                    <span>Headway: <strong className="text-white">~10 Menit</strong></span>
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-3.5 shrink-0 self-end sm:self-center">
                                                <div className="text-right">
                                                    <span className="block text-[10px] text-blue-200 font-bold uppercase tracking-wider">Tarif Flat</span>
                                                    <span className="text-base font-black text-[#4ADE80]">
                                                        Rp {Number(recommendedCorridor.fare).toLocaleString('id-ID')}
                                                    </span>
                                                </div>
                                                <a
                                                    href="#koridor"
                                                    onClick={() => setExpandedRouteId(recommendedCorridor.id)}
                                                    className="px-4 py-2.5 rounded-xl bg-[#1EA75A] hover:bg-[#168346] text-white text-xs font-extrabold transition-all shadow-sm hover:shadow flex items-center gap-1.5"
                                                >
                                                    <span>Lihat Halte</span>
                                                    <span>→</span>
                                                </a>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Right Column: Real Transit Visual Hub Card */}
                            <div className="lg:col-span-5 flex flex-col justify-between">
                                <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xl shadow-[#0C4A9E]/5 overflow-hidden flex flex-col h-full">
                                    {/* Bandung Aerial Transit Header */}
                                    <div className="relative h-48 bg-[#0D1B34] overflow-hidden group">
                                        <img
                                            src="/images/home_map_aerial_bandung.jpg"
                                            alt="Peta Udara Transit Kota Bandung"
                                            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B34] via-[#0C4A9E]/65 to-[#0D1B34]/45" />
                                        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
                                            <span className="px-3 py-1 rounded-full bg-[#1EA75A] text-white text-[11px] font-bold flex items-center gap-2 shadow-md border border-white/25">
                                                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                                                <span>LIVE GPS TELEMETRY</span>
                                            </span>
                                            <span className="px-2.5 py-1 rounded-full bg-[#0D1B34]/70 backdrop-blur-md text-blue-100 text-[10px] font-mono font-semibold border border-white/15">
                                                Bandung ITS Feed
                                            </span>
                                        </div>
                                        <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                                            <p className="text-sm font-extrabold text-white drop-shadow flex items-center gap-1.5">
                                                <span>Armada Trans Metro Bandung & Teman Bus</span>
                                            </p>
                                            <p className="text-[11px] text-blue-100/90 drop-shadow mt-0.5">
                                                Dilengkapi AC, CCTV, GPS Tracker & ramah disabilitas
                                            </p>
                                        </div>
                                    </div>

                                    {/* Live Bus Fleet Feed */}
                                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                                        <div>
                                            <div className="flex items-center justify-between mb-3">
                                                <div className="flex items-center gap-2">
                                                    <span className="w-2 h-2 rounded-full bg-[#0C4A9E]" />
                                                    <h3 className="text-xs font-black uppercase tracking-wider text-[#0D1B34]">
                                                        Status Kedatangan Terdekat
                                                    </h3>
                                                </div>
                                                <span className="text-[11px] font-mono text-[#168346] bg-[#E8F7EE] px-2.5 py-0.5 rounded-md border border-[#1EA75A]/30 font-semibold">
                                                    ● Real-Time
                                                </span>
                                            </div>

                                            <div className="space-y-2.5">
                                                {buses.length > 0 ? (
                                                    buses.slice(0, 3).map((bus, idx) => {
                                                        const current = bus.current_passengers ?? 0;
                                                        const max = bus.capacity ?? 45;
                                                        const pct = Math.min(100, Math.round((current / max) * 100));
                                                        const occColor = pct > 85 ? 'bg-[#E53935]' : pct > 60 ? 'bg-[#F59E0B]' : 'bg-[#1EA75A]';
                                                        const routeColor = bus.route?.color_hex || '#0C4A9E';

                                                        return (
                                                            <div
                                                                key={bus.id || idx}
                                                                className="relative p-3.5 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] flex flex-col gap-2 hover:bg-[#E8F1FC]/60 hover:border-[#0C4A9E]/30 transition-all duration-200 shadow-2xs overflow-hidden"
                                                            >
                                                                <div
                                                                    className="absolute left-0 top-0 bottom-0 w-1"
                                                                    style={{ backgroundColor: routeColor }}
                                                                />
                                                                <div className="flex items-center justify-between pl-1">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0C4A9E] to-[#093570] text-white flex items-center justify-center shrink-0 shadow-xs">
                                                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M8 7h8m-8 4h8m-7 6h6a2 2 0 002-2V7a3 3 0 00-3-3H10a3 3 0 00-3 3v8a2 2 0 002 2zm0 0v2m6-2v2" />
                                                                            </svg>
                                                                        </div>
                                                                        <div>
                                                                            <div className="flex items-center gap-2">
                                                                                <span className="font-mono font-black text-[#0D1B34] text-xs tracking-tight">
                                                                                    {bus.plate_number}
                                                                                </span>
                                                                                {bus.route && (
                                                                                    <span
                                                                                        className="px-2 py-0.5 rounded text-[10px] font-black text-white shadow-2xs"
                                                                                        style={{ backgroundColor: routeColor }}
                                                                                    >
                                                                                        {bus.route.code}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            <p className="text-[11px] text-[#6B7280] mt-0.5">
                                                                                Pengemudi: <strong className="text-[#0D1B34]">{bus.driver_name || 'Petugas Dishub'}</strong>
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                    <div className="text-right">
                                                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E8F7EE] text-[#168346] border border-[#1EA75A]/30">
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-[#1EA75A] animate-pulse" />
                                                                            Aktif di Jalur
                                                                        </span>
                                                                        <span className="block text-[10px] text-[#6B7280] font-semibold mt-1">
                                                                            {current} / {max} Kursi ({pct}%)
                                                                        </span>
                                                                    </div>
                                                                </div>

                                                                {/* Passenger Occupancy Bar */}
                                                                <div className="pt-1 pl-1">
                                                                    <div className="w-full bg-[#E5E7EB] h-1.5 rounded-full overflow-hidden">
                                                                        <div
                                                                            className={`h-full ${occColor} transition-all duration-500 rounded-full`}
                                                                            style={{ width: `${pct}%` }}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })
                                                ) : (
                                                    <div className="text-center py-6 text-xs text-[#6B7280]">
                                                        Memuat data telemetri bus...
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Bottom Quick Metric strip matching Lalampah Blue, Green & Yellow */}
                                        <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2.5 text-center">
                                            <div className="p-3 rounded-xl bg-[#E8F1FC]/75 border border-[#0C4A9E]/15 shadow-2xs">
                                                <div className="w-6 h-6 mx-auto mb-1 rounded-lg bg-[#0C4A9E]/15 text-[#0C4A9E] flex items-center justify-center">
                                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                                                    </svg>
                                                </div>
                                                <p className="text-xl font-black text-[#0D1B34]">{stats?.totalRoutes ?? routes.length}</p>
                                                <p className="text-[10px] font-bold text-[#093570] uppercase tracking-wider">Koridor Bus</p>
                                            </div>
                                            <div className="p-3 rounded-xl bg-[#E8F7EE]/85 border border-[#1EA75A]/20 shadow-2xs">
                                                <div className="w-6 h-6 mx-auto mb-1 rounded-lg bg-[#1EA75A]/15 text-[#168346] flex items-center justify-center">
                                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
                                                    </svg>
                                                </div>
                                                <p className="text-xl font-black text-[#168346]">{stats?.totalBuses ?? buses.length}</p>
                                                <p className="text-[10px] font-bold text-[#168346] uppercase tracking-wider">Armada GPS</p>
                                            </div>
                                            <div className="p-3 rounded-xl bg-[#FEF3C7]/75 border border-[#F59E0B]/25 shadow-2xs">
                                                <div className="w-6 h-6 mx-auto mb-1 rounded-lg bg-[#F59E0B]/20 text-[#92400E] flex items-center justify-center">
                                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                                                    </svg>
                                                </div>
                                                <p className="text-xl font-black text-[#92400E]">Rp 5.000</p>
                                                <p className="text-[10px] font-bold text-[#92400E] uppercase tracking-wider">Tarif Flat</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4. KORIDOR & JADWAL TRANSIT (Clear, Filterable, Expandable) */}
                <section className="py-16 bg-white border-b border-slate-200 scroll-mt-20" id="koridor">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                            <div>
                                <span className="text-xs font-bold text-[#0C4A9E] uppercase tracking-wider">
                                    Jaringan Rute Resmi Kota Bandung
                                </span>
                                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                                    Daftar Koridor & Jam Operasional
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                                    Pilih koridor untuk melihat lintasan rute, halte pemberhentian, dan waktu layanan.
                                </p>
                            </div>

                            {/* Search bar inside section */}
                            <div className="w-full md:w-72">
                                <input
                                    type="text"
                                    placeholder="Cari rute, nomor, atau halte..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full text-xs rounded-lg border-slate-300 focus:border-[#0C4A9E] focus:ring focus:ring-[#0C4A9E]/20 py-2.5 px-3"
                                />
                            </div>
                        </div>

                        {/* Filter Tabs */}
                        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-6 overflow-x-auto text-xs font-bold">
                            <button
                                type="button"
                                onClick={() => setActiveCorridorTab('all')}
                                className={`px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
                                    activeCorridorTab === 'all'
                                        ? 'bg-[#0C4A9E] text-white shadow-xs'
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                }`}
                            >
                                Semua Koridor ({routes.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveCorridorTab('tmb')}
                                className={`px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
                                    activeCorridorTab === 'tmb'
                                        ? 'bg-[#0C4A9E] text-white shadow-xs'
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                }`}
                            >
                                Trans Metro Bandung (TMB)
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveCorridorTab('tmp')}
                                className={`px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
                                    activeCorridorTab === 'tmp'
                                        ? 'bg-[#0C4A9E] text-white shadow-xs'
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                }`}
                            >
                                Trans Metro Pasundan (TMP)
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveCorridorTab('damri')}
                                className={`px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
                                    activeCorridorTab === 'damri'
                                        ? 'bg-[#0C4A9E] text-white shadow-xs'
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                }`}
                            >
                                Bus Kota DAMRI
                            </button>
                        </div>

                        {/* Route Grid Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredRoutes.map((corridor) => {
                                const isExpanded = expandedRouteId === corridor.id;
                                const stopsList = corridor.stops || [];

                                return (
                                    <div
                                        key={corridor.id}
                                        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between space-y-4"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between mb-2.5">
                                                <span
                                                    className="px-2.5 py-1 rounded text-xs font-black text-white shadow-xs"
                                                    style={{ backgroundColor: corridor.color_hex || '#0C4A9E' }}
                                                >
                                                    {corridor.code}
                                                </span>
                                                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                                                    Rp {Number(corridor.fare).toLocaleString('id-ID')} Flat
                                                </span>
                                            </div>

                                            <h3 className="text-base font-bold text-slate-900 leading-snug">
                                                {corridor.name}
                                            </h3>
                                            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                                                {corridor.service_type || 'Trans Metro Bandung'}
                                            </p>

                                            <div className="mt-3.5 pt-3.5 border-t border-slate-100 text-xs space-y-2 text-slate-600">
                                                <div className="flex items-start gap-2">
                                                    <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1 shrink-0" />
                                                    <span>Titik Awal: <strong className="text-slate-800">{corridor.origin}</strong></span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0" />
                                                    <span>Titik Akhir: <strong className="text-slate-800">{corridor.destination}</strong></span>
                                                </div>
                                                <div className="flex items-start gap-2 text-slate-500">
                                                    <span className="text-xs">🕒</span>
                                                    <span>Jam Operasional: <strong>{corridor.operating_hours || '05:30 - 21:00 WIB'}</strong></span>
                                                </div>
                                            </div>

                                            {/* Expandable stops */}
                                            {isExpanded && (
                                                <div className="mt-4 pt-3 border-t border-slate-100 bg-slate-50 -mx-5 -mb-4 p-4 rounded-b-2xl">
                                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2">
                                                        Urutan Halte Pemberhentian:
                                                    </p>
                                                    {stopsList.length > 0 ? (
                                                        <div className="space-y-2 pl-2 border-l-2 border-[#0C4A9E]/40 text-xs text-slate-700">
                                                            {stopsList.map((stop, sIdx) => (
                                                                <div key={stop.id || sIdx} className="flex items-center justify-between gap-2 pr-1">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="w-1.5 h-1.5 rounded-full bg-[#0C4A9E] -ml-[9px] shrink-0" />
                                                                        <span className="font-medium text-slate-800">{stop.name}</span>
                                                                    </div>
                                                                    {stop.latitude && stop.longitude && (
                                                                        <a
                                                                            href={`https://www.google.com/maps/dir/?api=1&destination=${stop.latitude},${stop.longitude}`}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200 transition-colors flex items-center gap-1 shrink-0"
                                                                            title="Buka petunjuk arah di Google Maps"
                                                                        >
                                                                            <span>🧭</span>
                                                                            <span>GMaps ↗</span>
                                                                        </a>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <p className="text-[11px] text-slate-500">
                                                            Halte: {corridor.origin} → Halte Alun-Alun → Halte Balai Kota → {corridor.destination}
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div className="pt-2">
                                            <button
                                                type="button"
                                                onClick={() => setExpandedRouteId(isExpanded ? null : corridor.id)}
                                                className="w-full py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors text-center"
                                            >
                                                {isExpanded ? 'Tutup Daftar Halte ▲' : 'Lihat Lintasan Halte ▼'}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* 5. PETA JARINGAN & INTEGRASI TRANSIT (Interactive Console) */}
                <section className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200/90 scroll-mt-20 relative overflow-hidden" id="peta">
                    {/* Subtle Ambient Background Accent */}
                    <div className="absolute top-1/2 left-0 w-96 h-96 bg-blue-400/5 rounded-full blur-3xl pointer-events-none -z-0" />
                    <div className="absolute top-10 right-10 w-80 h-80 bg-sky-400/5 rounded-full blur-3xl pointer-events-none -z-0" />

                    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                        {/* Section Header */}
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                            <div>
                                <span className="text-xs font-black text-[#0C4A9E] uppercase tracking-wider block">
                                    JARINGAN TRAYEK & KONEKTIVITAS KOTA BANDUNG
                                </span>
                                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                                    Peta Trayek, Jurusan & Simpul Transit
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                                    Pilih jurusan bus atau simpul terminal untuk memantau lintasan rute dan halte terdekat yang terhubung navigasi Google Maps.
                                </p>
                            </div>

                            {/* View Switcher Tabs: Trayek / Jurusan vs Simpul / Halte */}
                            <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-xl shadow-2xs self-start sm:self-auto text-xs font-bold">
                                <button
                                    type="button"
                                    onClick={() => setTransitConsoleView('trayek')}
                                    className={`px-3.5 py-2 rounded-lg transition-all flex items-center gap-1.5 ${
                                        transitConsoleView === 'trayek'
                                            ? 'bg-[#0C4A9E] text-white shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                                    }`}
                                >
                                    <span>🚍</span>
                                    <span>Jurusan / Trayek Bus ({routes.length})</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTransitConsoleView('simpul')}
                                    className={`px-3.5 py-2 rounded-lg transition-all flex items-center gap-1.5 ${
                                        transitConsoleView === 'simpul'
                                            ? 'bg-[#0C4A9E] text-white shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                                    }`}
                                >
                                    <span>🏢</span>
                                    <span>Simpul & Terminal ({dynamicTransitHubs.length})</span>
                                </button>
                            </div>
                        </div>

                        {/* Side-by-Side Transit Console */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                            {/* Left Column: List of Trayek or Hubs (col-span-4) */}
                            <div className="lg:col-span-4 space-y-3">
                                {transitConsoleView === 'trayek' ? (
                                    // List of Routes / Trayek
                                    routes.map((r) => {
                                        const isSelected = selectedRouteCode === r.code;
                                        const rStopsCount = (r.stops || stops.filter((s) => s.transit_route_id === r.id)).length;
                                        const rBusesCount = buses.filter((b) => b.transit_route_id === r.id || b.route?.code === r.code).length;

                                        return (
                                            <button
                                                key={r.code}
                                                type="button"
                                                onClick={() => setSelectedRouteCode(r.code)}
                                                className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 shadow-xs ${
                                                    isSelected
                                                        ? 'bg-white border-[#0C4A9E] ring-2 ring-[#0C4A9E]/20 shadow-md scale-[1.01]'
                                                        : 'bg-white hover:bg-slate-50/80 border-slate-200 hover:border-slate-300'
                                                }`}
                                            >
                                                <div className="space-y-1.5 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className="text-xs font-black px-2 py-0.5 rounded text-white shadow-2xs"
                                                            style={{ backgroundColor: r.color_hex || '#0C4A9E' }}
                                                        >
                                                            {r.code}
                                                        </span>
                                                        <span className="text-[11px] font-bold text-slate-500 truncate">
                                                            {r.service_type || 'Trans Metro Bandung'}
                                                        </span>
                                                    </div>

                                                    <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                                                        {r.origin} ⇄ {r.destination}
                                                    </h4>

                                                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                                        <span className="font-semibold text-slate-700">{r.name}</span>
                                                        <span>•</span>
                                                        <span>{rStopsCount} Halte</span>
                                                        {rBusesCount > 0 && (
                                                            <>
                                                                <span>•</span>
                                                                <span className="text-emerald-700 font-bold">{rBusesCount} Bus</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Selection Indicator */}
                                                <div className="shrink-0">
                                                    <div
                                                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                                                            isSelected
                                                                ? 'border-[#0C4A9E] bg-[#0C4A9E]'
                                                                : 'border-slate-300 bg-white'
                                                        }`}
                                                    >
                                                        {isSelected && (
                                                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                                        )}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })
                                ) : (
                                    // List of Hubs / Terminals
                                    dynamicTransitHubs.map((hub) => {
                                        const isSelected = selectedHub === hub.name;
                                        return (
                                            <button
                                                key={hub.name}
                                                type="button"
                                                onClick={() => setSelectedHub(hub.name)}
                                                className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 shadow-xs ${
                                                    isSelected
                                                        ? 'bg-white border-[#0C4A9E] ring-2 ring-[#0C4A9E]/20 shadow-md'
                                                        : 'bg-white hover:bg-slate-50/80 border-slate-200 hover:border-slate-300'
                                                }`}
                                            >
                                                <div className="space-y-1">
                                                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                                                        <span>{hub.name}</span>
                                                    </h4>
                                                    <p className="text-[11px] text-slate-500 font-medium">
                                                        {hub.type}
                                                    </p>
                                                    <div className="flex flex-wrap gap-1 pt-1">
                                                        {hub.connectingRoutes.slice(0, 3).map((r, rIdx) => (
                                                            <span
                                                                key={rIdx}
                                                                className={`text-[10px] font-black px-2 py-0.5 rounded ${
                                                                    isSelected
                                                                        ? 'bg-blue-50 text-[#0C4A9E] border border-blue-200'
                                                                        : 'bg-slate-100 text-slate-600'
                                                                }`}
                                                            >
                                                                {r}
                                                            </span>
                                                        ))}
                                                        {hub.connectingRoutes.length > 3 && (
                                                            <span className="text-[10px] text-slate-400 font-bold self-center">
                                                                +{hub.connectingRoutes.length - 3}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Selection Radio Indicator */}
                                                <div className="shrink-0">
                                                    <div
                                                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                                                            isSelected
                                                                ? 'border-[#0C4A9E] bg-[#0C4A9E]'
                                                                : 'border-slate-300 bg-white'
                                                        }`}
                                                    >
                                                        {isSelected && (
                                                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                                        )}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })
                                )}
                            </div>

                            {/* Right Column: Live Map & Detailed Dock (col-span-8) */}
                            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                                {/* Map Card Header with Current Indicator */}
                                <div className="px-5 py-3.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                                        <span className="font-extrabold uppercase tracking-wide text-slate-800 text-[11px]">
                                            PETA JARINGAN TRANSIT LIVE KOTA BANDUNG (OPENSTREETMAP)
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-slate-500 text-[11px]">
                                            {transitConsoleView === 'trayek' ? 'Trayek Aktif:' : 'Simpul:'}
                                        </span>
                                        <span className="font-extrabold text-[#0C4A9E] bg-blue-50 px-2 py-0.5 rounded border border-blue-200 text-[11px]">
                                            {transitConsoleView === 'trayek'
                                                ? `${activeRouteData.code} • ${activeRouteData.origin} ⇄ ${activeRouteData.destination}`
                                                : activeHubData.name}
                                        </span>
                                    </div>
                                </div>

                                {/* Leaflet Real Time Transit Map */}
                                <div className="relative">
                                    <RealTimeTransitMap
                                        routes={routes}
                                        buses={buses}
                                        stops={stops}
                                        focusHub={transitConsoleView === 'simpul' ? activeHubData : null}
                                        focusRouteCode={transitConsoleView === 'trayek' ? activeRouteData.code : null}
                                        height="480px"
                                        showControls={true}
                                    />
                                </div>

                                {/* Bottom Information Panel */}
                                {transitConsoleView === 'trayek' ? (
                                    // Trayek / Jurusan Info & All Stops Sequence
                                    <div className="p-5 bg-white border-t border-slate-200 space-y-4">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span
                                                        className="px-2.5 py-0.5 rounded text-xs font-black text-white shadow-2xs"
                                                        style={{ backgroundColor: activeRouteData.color_hex || '#0C4A9E' }}
                                                    >
                                                        {activeRouteData.code}
                                                    </span>
                                                    <span className="text-xs font-bold text-slate-500">
                                                        {activeRouteData.service_type || 'Trans Metro Bandung'}
                                                    </span>
                                                </div>
                                                <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                                                    {activeRouteData.origin} ⇄ {activeRouteData.destination}
                                                </h3>
                                                <p className="text-xs text-slate-600 mt-0.5">
                                                    {activeRouteData.name} • Jam Layanan: <strong>{activeRouteData.operating_hours || '05:30 - 21:00 WIB'}</strong>
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                                <span className="text-xs font-extrabold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                                                    Rp {Number(activeRouteData.fare).toLocaleString('id-ID')} Flat
                                                </span>
                                                <a
                                                    href="#cari-rute"
                                                    onClick={() => {
                                                        setSelectedOrigin(activeRouteData.origin);
                                                        setSelectedDestination(activeRouteData.destination);
                                                    }}
                                                    className="px-4 py-2 rounded-xl bg-[#0C4A9E] hover:bg-[#093570] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                                                >
                                                    <span>Cari Jadwal Trayek Ini</span>
                                                    <span>→</span>
                                                </a>
                                            </div>
                                        </div>

                                        {/* Sequence of Halte on this Trayek with Google Maps Direction */}
                                        <div className="pt-3 border-t border-slate-100 space-y-2.5">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                                <span className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                                                    <span>🚏</span>
                                                    <span>Lintasan Halte Trayek {activeRouteData.code} ({routeStops.length} Halte):</span>
                                                </span>
                                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 self-start sm:self-auto flex items-center gap-1">
                                                    <span>📍</span>
                                                    <span>Terintegrasi Navigasi Google Maps</span>
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                {routeStops.map((stop, sIdx) => {
                                                    const gmapsUrl = stop.latitude && stop.longitude
                                                        ? `https://www.google.com/maps/dir/?api=1&destination=${stop.latitude},${stop.longitude}`
                                                        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.name + ' Bandung')}`;

                                                    return (
                                                        <div
                                                            key={stop.id || sIdx}
                                                            className="p-3 rounded-xl bg-slate-50/90 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all flex items-center justify-between gap-3 shadow-2xs"
                                                        >
                                                            <div className="space-y-0.5 min-w-0">
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className="w-5 h-5 rounded-full bg-[#0C4A9E] text-white text-[10px] font-black flex items-center justify-center shrink-0">
                                                                        {sIdx + 1}
                                                                    </span>
                                                                    <span className="font-bold text-xs text-slate-900 truncate">
                                                                        {stop.name}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pl-6.5">
                                                                    <span>{stop.has_shelter ? 'Shelter Tertutup' : 'Plang Bus'}</span>
                                                                    {sIdx === 0 && <span className="font-bold text-emerald-700">• Titik Awal</span>}
                                                                    {sIdx === routeStops.length - 1 && <span className="font-bold text-rose-700">• Titik Akhir</span>}
                                                                </div>
                                                            </div>

                                                            <a
                                                                href={gmapsUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                title={`Buka petunjuk arah ke ${stop.name} di Google Maps`}
                                                                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-300 hover:border-emerald-600 text-[11px] font-bold transition-all flex items-center gap-1.5 shrink-0 shadow-2xs group"
                                                            >
                                                                <svg className="w-3.5 h-3.5 text-emerald-600 group-hover:text-white" viewBox="0 0 24 24" fill="currentColor">
                                                                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                                                                </svg>
                                                                <span>Arahkan</span>
                                                                <span className="text-[10px]">↗</span>
                                                            </a>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    // Simpul / Terminal Info
                                    <div className="p-5 bg-white border-t border-slate-200 space-y-3.5">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <div>
                                                <span className="text-[11px] font-bold text-slate-500 block uppercase tracking-wider">
                                                    Karakteristik Simpul
                                                </span>
                                                <h3 className="text-base font-extrabold text-slate-900">
                                                    {activeHubData.type}
                                                </h3>
                                            </div>
                                            <span className="self-start sm:self-center text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5">
                                                <span>♿</span>
                                                <span>Halte Terbuka & Ramah Disabilitas</span>
                                            </span>
                                        </div>

                                        <p className="text-xs text-slate-600 leading-relaxed">
                                            {activeHubData.description}
                                        </p>

                                        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium pt-1 border-t border-slate-100">
                                            <span>📍</span>
                                            <span>{activeHubData.address}</span>
                                        </div>

                                        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div className="space-y-1.5">
                                                <span className="text-[11px] font-bold text-slate-700 block uppercase tracking-wider">
                                                    Koridor yang Melintasi Simpul Ini:
                                                </span>
                                                <div className="flex flex-wrap gap-2">
                                                    {activeHubData.connectingRoutes.length > 0 ? (
                                                        activeHubData.connectingRoutes.map((cr, idx) => (
                                                            <span
                                                                key={idx}
                                                                className="px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-bold text-[#0C4A9E] flex items-center gap-1.5 shadow-2xs"
                                                            >
                                                                <span>🚍</span>
                                                                <span>Koridor {cr}</span>
                                                            </span>
                                                        ))
                                                    ) : (
                                                        <span className="text-xs text-slate-400">Tidak ada rute langsung</span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
                                                {activeHubData.latitude && activeHubData.longitude && (
                                                    <a
                                                        href={`https://www.google.com/maps/dir/?api=1&destination=${activeHubData.latitude},${activeHubData.longitude}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 shrink-0"
                                                        title={`Buka petunjuk arah ke ${activeHubData.name} di Google Maps`}
                                                    >
                                                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                                                        </svg>
                                                        <span>Petunjuk Arah Google Maps</span>
                                                        <span className="text-[10px] font-black bg-white/20 px-1 py-0.2 rounded">GMaps ↗</span>
                                                    </a>
                                                )}

                                                <a
                                                    href="#cari-rute"
                                                    onClick={() => setSelectedOrigin(activeHubData.name)}
                                                    className="px-4 py-2 rounded-xl bg-[#0C4A9E] hover:bg-[#093570] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 shrink-0"
                                                >
                                                    <span>Cari Rute dari Sini</span>
                                                    <span>→</span>
                                                </a>
                                            </div>
                                        </div>

                                        {/* Halte Terdekat di Sekitar Simpul Ini */}
                                        {nearbyStops.length > 0 && (
                                            <div className="pt-3 border-t border-slate-100 space-y-2.5">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                                    <span className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                                                        <span>🚏</span>
                                                        <span>Halte Terdekat di Sekitar Simpul ({nearbyStops.length} Halte):</span>
                                                    </span>
                                                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 self-start sm:self-auto flex items-center gap-1">
                                                        <span>📍</span>
                                                        <span>Terintegrasi Navigasi Google Maps</span>
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                    {nearbyStops.map((stop) => {
                                                        const gmapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${stop.latitude},${stop.longitude}`;
                                                        return (
                                                            <div
                                                                key={stop.id}
                                                                className="p-3 rounded-xl bg-slate-50/90 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all flex items-center justify-between gap-3 shadow-2xs"
                                                            >
                                                                <div className="space-y-0.5 min-w-0">
                                                                    <div className="flex items-center gap-1.5">
                                                                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                                                        <span className="font-bold text-xs text-slate-900 truncate">
                                                                            {stop.name}
                                                                        </span>
                                                                    </div>
                                                                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                                                        <span className="font-semibold text-slate-700">
                                                                            {stop.distanceMeters < 1000
                                                                                ? `${stop.distanceMeters} m`
                                                                                : `${stop.distanceKm.toFixed(1)} km`}
                                                                        </span>
                                                                        <span>•</span>
                                                                        <span>~{stop.walkMinutes} mnt jalan</span>
                                                                        {stop.route?.code && (
                                                                            <>
                                                                                <span>•</span>
                                                                                <span className="font-bold text-[#0C4A9E]">
                                                                                    {stop.route.code}
                                                                                </span>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <a
                                                                    href={gmapsUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    title={`Buka petunjuk arah ke ${stop.name} di Google Maps`}
                                                                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-300 hover:border-emerald-600 text-[11px] font-bold transition-all flex items-center gap-1.5 shrink-0 shadow-2xs group"
                                                                >
                                                                    <svg className="w-3.5 h-3.5 text-emerald-600 group-hover:text-white" viewBox="0 0 24 24" fill="currentColor">
                                                                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                                                                    </svg>
                                                                    <span>Arahkan</span>
                                                                    <span className="text-[10px]">↗</span>
                                                                </a>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* 6. PANDUAN TARIF & CARA BAYAR (Clear, Useful, Authentic) */}
                <section className="py-16 bg-white border-b border-slate-200 scroll-mt-20" id="tarif">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center max-w-2xl mx-auto mb-12">
                            <span className="text-xs font-bold text-[#0C4A9E] uppercase tracking-wider">
                                Standar Tarif Dishub Kota Bandung
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                                Tarif Resmi & Metode Pembayaran
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-600 mt-1">
                                Nikmati kemudahan bertransportasi tanpa antre dengan satu tarif flat terjangkau untuk seluruh penjuru kota.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Tarif Flat Box */}
                            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                                <div className="w-10 h-10 rounded-xl bg-blue-100 text-[#0C4A9E] flex items-center justify-center text-xl font-bold">
                                    💰
                                </div>
                                <h3 className="text-base font-bold text-slate-900">1. Skema Tarif Flat</h3>
                                <div className="space-y-2 text-xs text-slate-600">
                                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                                        <span>Penumpang Umum</span>
                                        <strong className="text-slate-900">Rp 4.900 - Rp 5.000</strong>
                                    </div>
                                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                                        <span>Pelajar & Mahasiswa</span>
                                        <strong className="text-emerald-700">Rp 2.000</strong>
                                    </div>
                                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                                        <span>Lansia & Disabilitas</span>
                                        <strong className="text-emerald-700">Gratis (Rp 0)</strong>
                                    </div>
                                </div>
                                <p className="text-[11px] text-slate-500">
                                    * Tarif berlaku sama untuk jarak dekat maupun jauh dalam satu kali naik bus.
                                </p>
                            </div>

                            {/* Pembayaran Non-Tunai QRIS */}
                            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-[#1EA75A] flex items-center justify-center text-xl font-bold">
                                    📱
                                </div>
                                <h3 className="text-base font-bold text-slate-900">2. Scan QRIS Dinamis</h3>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                    Mendukung scan QRIS dari seluruh aplikasi mobile banking (BCA, Mandiri, BRI, BNI, BSI, Bank bjb) dan e-wallet (GoPay, OVO, Dana, LinkAja, ShopeePay).
                                </p>
                                <div className="pt-2 flex items-center gap-2 text-[11px] font-bold text-slate-500">
                                    <span className="px-2 py-1 rounded bg-white border border-slate-200">QRIS Nasional</span>
                                    <span className="px-2 py-1 rounded bg-white border border-slate-200">Bebas Biaya Admin</span>
                                </div>
                            </div>

                            {/* Kartu Uang Elektronik & Tiket Digital */}
                            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                                <div className="w-10 h-10 rounded-xl bg-amber-100 text-[#F59E0B] flex items-center justify-center text-xl font-bold">
                                    💳
                                </div>
                                <h3 className="text-base font-bold text-slate-900">3. Kartu Elektronik & E-Ticket</h3>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                    Cukup tap kartu e-Money, Flazz, Brizzi, atau TapCash di perangkat Tap-on-Bus (TOB), atau tunjukkan QR tiket digital dari aplikasi mobile Lalampah kepada petugas.
                                </p>
                                <div className="pt-2 flex items-center gap-2 text-[11px] font-bold text-slate-500">
                                    <span className="px-2 py-1 rounded bg-white border border-slate-200">Tap-on-Bus</span>
                                    <span className="px-2 py-1 rounded bg-white border border-slate-200">Resmi Dishub</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 7. BERITA & PENGUMUMAN DISHUB KOTA BANDUNG */}
                <section className="py-16 bg-slate-50 border-b border-slate-200 scroll-mt-20" id="berita">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                            <div>
                                <span className="text-xs font-bold text-[#0C4A9E] uppercase tracking-wider">
                                    Informasi Resmi
                                </span>
                                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                                    Warta & Kebijakan Transportasi
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                                    Update terkini mengenai penambahan koridor, uji coba bus listrik, dan rekayasa lalu lintas.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {news.length > 0 ? (
                                news.slice(0, 3).map((item) => (
                                    <article
                                        key={item.id}
                                        className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
                                    >
                                        <div>
                                            <div className="h-44 bg-slate-100 overflow-hidden relative">
                                                <img
                                                    src={item.image_url || '/images/news_brt_koridor5.jpg'}
                                                    alt={item.title}
                                                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                                                />
                                                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-xs text-[10px] font-black tracking-wider text-[#0C4A9E] shadow-xs">
                                                    {item.category || 'INFORMASI RESMI'}
                                                </span>
                                            </div>

                                            <div className="p-5 space-y-2">
                                                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                                    <span>{item.author || 'Dishub Kota Bandung'}</span>
                                                    <span>•</span>
                                                    <span>{item.read_time || '3 Menit'}</span>
                                                </div>
                                                <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                                                    {item.title}
                                                </h3>
                                                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                                                    {item.summary || item.content}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="px-5 pb-5 pt-2">
                                            <span className="text-xs font-bold text-[#0C4A9E] hover:underline cursor-pointer">
                                                Baca Selengkapnya →
                                            </span>
                                        </div>
                                    </article>
                                ))
                            ) : (
                                <div className="col-span-3 text-center py-8 text-xs text-slate-500">
                                    Belum ada artikel berita terkini.
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* 8. APLIKASI PENUMPANG MOBILE (Resmi Dishub Kota Bandung dengan Aksen Batik Mega Mendung) */}
                <section className="py-16 bg-white border-b border-slate-200 scroll-mt-20" id="aplikasi">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="bg-[#0D1B34] rounded-3xl p-8 sm:p-12 text-white flex flex-col lg:flex-row items-center justify-between gap-8 relative overflow-hidden shadow-xl">
                            {/* Watermark Siluet Tradisional Batik Mega Mendung Biru (Harmonis dengan Palet Transit Dishub) */}
                            <img
                                src="/images/batik_megamendung_blue.png"
                                alt=""
                                aria-hidden="true"
                                className="absolute -right-10 -bottom-8 w-80 sm:w-[480px] pointer-events-none opacity-25 select-none object-contain"
                            />
                            {/* Watermark Line Art (Garis Kontur Halus) di Sudut Kiri Atas */}
                            <img
                                src="/images/batik_megamendung_lineart.png"
                                alt=""
                                aria-hidden="true"
                                className="absolute -left-12 -top-10 w-64 pointer-events-none opacity-15 select-none object-contain -rotate-6"
                            />

                            <div className="space-y-4 max-w-xl text-center lg:text-left z-10">
                                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#0C4A9E] text-white border border-blue-400/20">
                                    <span>Aplikasi Mobile Resmi (Android)</span>
                                </span>
                                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
                                    Unduh Aplikasi Lalampah di Smartphone Anda
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                    Dapatkan pengalaman bepergian di Bandung tanpa rasa cemas: ketahui posisi bus terkini di peta secara langsung, notifikasi armada mendekati halte, dan beli tiket perjalanan dengan aman.
                                </p>

                                <div className="pt-2 flex flex-wrap justify-center lg:justify-start gap-3">
                                    <a
                                        href="/downloads/lalampah-v1.0.4.apk"
                                        download="lalampah-v1.0.4.apk"
                                        className="px-6 py-3.5 rounded-xl bg-[#1EA75A] hover:bg-[#168346] text-white text-xs font-bold flex items-center gap-2.5 shadow-sm transition-colors"
                                    >
                                        <svg className="w-4 h-4 text-white shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                        </svg>
                                        <span>Unduh File APK Lalampah v1.0.4</span>
                                    </a>
                                    <Link
                                        href={user ? route('dashboard') : route('login')}
                                        className="px-6 py-3.5 rounded-xl bg-[#1C2C4E] hover:bg-[#253966] text-white text-xs font-bold transition-colors border border-white/5"
                                    >
                                        Portal Khusus Petugas & Operator →
                                    </Link>
                                </div>
                            </div>

                            {/* Mobile App Download Card (Clean & Solid tanpa Batik di dalam kartu) */}
                            <div className="bg-[#142342] rounded-2xl border border-white/10 p-6 flex flex-col items-center text-center shrink-0 w-64 z-20 shadow-2xl">
                                <div className="w-14 h-14 rounded-2xl bg-white p-2.5 flex items-center justify-center mb-3 shadow-sm">
                                    <img
                                        src="/images/logo_lalampah.png"
                                        alt="Lalampah Logo"
                                        className="w-10 h-10 object-contain"
                                    />
                                </div>
                                <h4 className="text-sm font-bold text-white">Lalampah Android</h4>
                                <p className="text-[11px] text-slate-300 mt-0.5">Versi 1.0.4 • 24 MB</p>
                                <div className="my-3 p-2.5 bg-white rounded-xl shadow-xs">
                                    <img
                                        src="/images/qr_download_apk.svg"
                                        alt="QR Code Unduh Lalampah"
                                        className="w-28 h-28 object-contain"
                                    />
                                </div>
                                <p className="text-[10px] text-slate-300">
                                    Kompatibel dengan Android 9.0 ke atas
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 9. FOOTER (Professional, Legitimate, Clean) */}
                <footer className="bg-slate-900 text-slate-300 py-12 text-xs">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-800">
                            <div className="space-y-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-lg bg-white p-0.5 flex items-center justify-center shadow-sm">
                                        <img
                                            src="/images/logo_lalampah.png"
                                            alt="Logo Lalampah"
                                            className="w-full h-full object-contain"
                                        />
                                    </div>
                                    <span className="text-sm font-bold text-white tracking-wide">
                                        LALAMPAH BANDUNG
                                    </span>
                                </div>
                                <p className="text-slate-400 leading-relaxed">
                                    Layanan Lacak Mobilitas Pangangkutan Harian Kota Bandung. Platform integrasi data transportasi publik terpadu di bawah naungan Dinas Perhubungan Kota Bandung.
                                </p>
                            </div>

                            <div>
                                <h4 className="font-bold text-white uppercase tracking-wider mb-3">
                                    Moda Terintegrasi
                                </h4>
                                <ul className="space-y-2 text-slate-400">
                                    <li>Trans Metro Bandung (TMB Koridor 1 - 5)</li>
                                    <li>Trans Metro Pasundan (TMP Teman Bus)</li>
                                    <li>Perum DAMRI Cabang Bandung</li>
                                    <li>Feeder & Angkutan Lingkungan</li>
                                </ul>
                            </div>

                            <div>
                                <h4 className="font-bold text-white uppercase tracking-wider mb-3">
                                    Dinas Perhubungan Bandung
                                </h4>
                                <p className="text-slate-400 leading-relaxed">
                                    Gedung Dinas Perhubungan Kota Bandung<br />
                                    Jl. Soekarno-Hatta No. 205, Bandung<br />
                                    Jawa Barat, 40235<br />
                                    Telepon: (022) 522-0749<br />
                                    Email: dishub@bandung.go.id
                                </p>
                            </div>

                            <div>
                                <h4 className="font-bold text-white uppercase tracking-wider mb-3">
                                    Akses Cepat Pengelola
                                </h4>
                                <div className="space-y-2">
                                    <Link
                                        href={route('login')}
                                        className="inline-block px-4 py-2 rounded-lg bg-[#0C4A9E] hover:bg-[#093570] text-white font-bold transition-colors"
                                    >
                                        Portal Pengemudi & Operator →
                                    </Link>
                                    <p className="text-[11px] text-slate-400">
                                        Masuk untuk input telemetri GPS armada, validasi tiket QR, dan pemantauan koridor.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-500 text-[11px]">
                            <p>© 2026 Pemerintah Kota Bandung • Dinas Perhubungan. Seluruh hak cipta dilindungi.</p>
                            <p>Lalampah Mobility & Intelligent Transit Systems (ITS)</p>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
