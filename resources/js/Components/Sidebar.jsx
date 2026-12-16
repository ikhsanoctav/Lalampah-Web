import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link } from '@inertiajs/react';

export default function Sidebar({
    sidebarOpen,
    setSidebarOpen,
    sidebarCollapsed = false,
    onToggleCollapse,
    user,
    currentBadge,
    initials,
    currentTab,
    onTabChange,
}) {
    const role = user?.role || 'penumpang';

    // Role-specific navigation groups as mandated by PRD Enterprise Edition (Section 3 & 9)
    const getNavigationGroups = () => {
        // 1. SUPERADMIN DISHUB KOTA BANDUNG
        if (role === 'superadmin') {
            return [
                {
                    group: 'KOMANDO KOTA DISHUB',
                    items: [
                        {
                            id: 'overview',
                            name: 'Ringkasan Eksekutif Kota',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#overview',
                        },
                        {
                            id: 'armada',
                            name: 'Monitoring Seluruh Armada',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
                                </svg>
                            ),
                            href: route('dashboard') + '#armada',
                            badge: 'GPS Live',
                        },
                        {
                            id: 'koridor',
                            name: 'Manajemen Koridor (GIS)',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                                </svg>
                            ),
                            href: route('dashboard') + '#koridor',
                        },
                        {
                            id: 'halte',
                            name: 'Editor Titik Halte (GIS)',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#halte',
                        },
                    ],
                },
                {
                    group: 'PENGAWASAN & REGULASI',
                    items: [
                        {
                            id: 'audit_tiket',
                            name: 'Transaksi Harian & Audit Tiket',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#audit_tiket',
                            badge: 'Harian',
                        },
                        {
                            id: 'cms_berita',
                            name: 'CMS Siaran Darurat Kota',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#cms_berita',
                        },
                        {
                            id: 'users',
                            name: 'Manajemen Akun Pengguna',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#users',
                        },
                    ],
                },
            ];
        }

        // 2. OPERATOR ARMADA BUS (DAMRI / TMB / TMP)
        if (role === 'operator') {
            return [
                {
                    group: 'OPERASIONAL ARMADA',
                    items: [
                        {
                            id: 'overview',
                            name: 'Kinerja Layanan & BTS',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#overview',
                        },
                        {
                            id: 'armada',
                            name: 'Fleet Radar Armada Saya',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
                                </svg>
                            ),
                            href: route('dashboard') + '#armada',
                            badge: 'Radar Live',
                        },
                        {
                            id: 'manajemen_bus',
                            name: 'Inventaris Bus & Supir',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                </svg>
                            ),
                            href: route('dashboard') + '#manajemen_bus',
                        },
                        {
                            id: 'koridor',
                            name: 'Koridor Trayek Operator',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                                </svg>
                            ),
                            href: route('dashboard') + '#koridor',
                        },
                    ],
                },
                {
                    group: 'REKAPITULASI & KEUANGAN',
                    items: [
                        {
                            id: 'transaksi_harian',
                            name: 'Transaksi Harian Armada',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#transaksi_harian',
                            badge: 'Harian',
                        },
                        {
                            id: 'laporan_ritase',
                            name: 'Rekapitulasi Ritase & Finansial',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#laporan_ritase',
                        },
                        {
                            id: 'cms_berita',
                            name: 'Informasi Resmi Dishub',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#cms_berita',
                        },
                    ],
                },
            ];
        }

        // 3. PETUGAS HALTE / VERIFIKATOR LOKET
        if (role === 'petugas') {
            return [
                {
                    group: 'LOKET HALTE & VERIFIKATOR',
                    items: [
                        {
                            id: 'scanner',
                            name: 'Scanner Tiket QRIS',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#scanner',
                            badge: 'Verifikasi',
                        },
                        {
                            id: 'catat_penumpang',
                            name: 'Catat Penumpang Khusus',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#catat_penumpang',
                        },
                        {
                            id: 'laporan_shift',
                            name: 'Transaksi & Validasi Harian',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                                </svg>
                            ),
                            href: route('dashboard') + '#laporan_shift',
                            badge: 'Harian',
                        },
                    ],
                },
                {
                    group: 'INFORMASI TRANSIT',
                    items: [
                        {
                            id: 'armada',
                            name: 'Armada Menuju Halte',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
                                </svg>
                            ),
                            href: route('dashboard') + '#armada',
                        },
                        {
                            id: 'koridor',
                            name: 'Jalur Koridor Melintas',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                                </svg>
                            ),
                            href: route('dashboard') + '#koridor',
                        },
                    ],
                },
            ];
        }

        // 4. PENGEMUDI / SUPIR BUS COCKPIT
        if (role === 'pengemudi') {
            return [
                {
                    group: 'COCKPIT DINAS PENGEMUDI',
                    items: [
                        {
                            id: 'driver_cockpit',
                            name: 'Cockpit Dinas & Okupansi',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                                </svg>
                            ),
                            href: route('dashboard') + '#driver_cockpit',
                            badge: 'Cockpit',
                        },
                        {
                            id: 'qris_display',
                            name: 'Layar QRIS Penumpang',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#qris_display',
                            badge: 'QRIS',
                        },
                        {
                            id: 'riwayat_tarikan',
                            name: 'Transaksi Harian Bus Saya',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#riwayat_tarikan',
                            badge: 'Harian',
                        },
                        {
                            id: 'armada',
                            name: 'Peta Telematika & Halte',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                                </svg>
                            ),
                            href: route('dashboard') + '#armada',
                        },
                        {
                            id: 'panic_sos',
                            name: 'Protokol Darurat SOS',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#panic_sos',
                            badge: 'SOS',
                        },
                    ],
                },
                {
                    group: 'INFORMASI JALUR',
                    items: [
                        {
                            id: 'cms_berita',
                            name: 'Warta Dishub & Rekayasa Arus',
                            icon: (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                                </svg>
                            ),
                            href: route('dashboard') + '#cms_berita',
                        },
                    ],
                },
            ];
        }

        // 5. PENUMPANG KOMUTER TRANSIT
        return [
            {
                group: 'PERJALANAN SAYA',
                items: [
                    {
                        id: 'scan_bus',
                        name: 'Scan Barcode di Bus',
                        icon: (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                            </svg>
                        ),
                        href: route('dashboard') + '#scan_bus',
                        badge: '1 Bis 1 QR',
                    },
                    {
                        id: 'tiket_aktif',
                        name: 'Tiket Digital Aktif Saya',
                        icon: (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                            </svg>
                        ),
                        href: route('dashboard') + '#tiket_aktif',
                        badge: 'QRIS 2 Jam',
                    },
                    {
                        id: 'beli_tiket',
                        name: 'Beli Tiket QRIS Instan',
                        icon: (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                        ),
                        href: route('dashboard') + '#beli_tiket',
                    },
                    {
                        id: 'riwayat_tiket',
                        name: 'Riwayat Perjalanan',
                        icon: (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        ),
                        href: route('dashboard') + '#riwayat_tiket',
                    },
                ],
            },
            {
                group: 'INFORMASI MOBILITAS',
                items: [
                    {
                        id: 'peta_transit',
                        name: 'Peta Live Posisi Bus',
                        icon: (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                            </svg>
                        ),
                        href: route('dashboard') + '#peta_transit',
                        badge: 'Live',
                    },
                    {
                        id: 'koridor',
                        name: 'Koridor & Tarif Transit',
                        icon: (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        ),
                        href: route('dashboard') + '#koridor',
                    },
                    {
                        id: 'cms_berita',
                        name: 'Warta & Kebijakan Dishub',
                        icon: (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                            </svg>
                        ),
                        href: route('dashboard') + '#cms_berita',
                    },
                ],
            },
        ];
    };

    const navigationGroups = getNavigationGroups();

    const systemGroup = {
        group: 'SISTEM & AKUN',
        items: [
            {
                id: 'profil',
                name: 'Pengaturan Profil',
                icon: (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                ),
                href: route('profile.edit'),
                active: route().current('profile.edit'),
            },
        ],
    };

    const handleItemClick = (item) => {
        setSidebarOpen(false);
        if (onTabChange && item.id) {
            onTabChange(item.id);
        }
    };

    return (
        <>
            {/* Mobile Sidebar Backdrop */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs md:hidden transition-opacity"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* SIDEBAR ASIDE - BRIGHT WHITE THEME (PINNED / NON-SCROLLING IN DESKTOP, COLLAPSIBLE) */}
            <aside
                className={`lalampah-sidebar-desktop fixed inset-y-0 left-0 z-50 bg-white border-r border-slate-200/90 shadow-sm flex flex-col justify-between transition-all duration-300 ease-in-out md:static md:relative md:h-full md:shrink-0 ${
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
                } ${sidebarCollapsed ? 'is-collapsed w-72 md:w-20' : 'is-expanded w-72'}`}
            >
                {/* Desktop Floating Border Edge Toggle Button (Linear / Notion Style) */}
                {onToggleCollapse && (
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        className="hidden md:flex items-center justify-center absolute -right-3.5 top-[18px] z-40 w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm text-slate-500 hover:text-[#0C4A9E] hover:border-blue-300 hover:bg-blue-50 transition-all hover:scale-110 active:scale-95 cursor-pointer"
                        title={sidebarCollapsed ? 'Perluas Menu Sidebar (Expand)' : 'Ciutkan Menu Sidebar (Collapse)'}
                        aria-label="Toggle Sidebar"
                    >
                        <svg
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                sidebarCollapsed ? 'rotate-180' : ''
                            }`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="2.5"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                )}

                {/* Top Section */}
                <div className="overflow-y-auto flex-1 overflow-x-hidden">
                    {/* Header Brand */}
                    <div className={`h-16 flex items-center border-b border-slate-100 sticky top-0 bg-white/95 backdrop-blur z-10 transition-all ${
                        sidebarCollapsed ? 'md:px-3 px-6 justify-between md:justify-center' : 'px-6 justify-between'
                    }`}>
                        <Link href={route('dashboard')} className="flex items-center gap-3 group overflow-hidden">
                            <ApplicationLogo className="h-10 w-10 shrink-0 transition-transform group-hover:scale-105" />
                            <div className={`flex flex-col ${sidebarCollapsed ? 'md:hidden flex' : 'flex'}`}>
                                <div className="flex items-center">
                                    <span className="text-xl font-black tracking-tight text-slate-900 font-sans">
                                        LALAMPAH
                                    </span>
                                </div>
                                <span className="text-[9px] font-semibold tracking-wider text-slate-400 uppercase -mt-0.5">
                                    {role === 'superadmin' ? 'Command Center Dishub' : role === 'operator' ? 'Portal Operator Armada' : role === 'petugas' ? 'Verifikator Halte' : role === 'pengemudi' ? 'Cockpit Driver' : 'Portal Komuter'}
                                </span>
                            </div>
                        </Link>

                        {/* Mobile Drawer Close Button */}
                        <button
                            onClick={() => setSidebarOpen(false)}
                            className="md:hidden text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Active User Chip (Bright) */}
                    {sidebarCollapsed ? (
                        <div className="hidden md:flex justify-center my-4" title={`${user?.name} • ${currentBadge?.label}`}>
                            <div className="relative">
                                <div className="w-10 h-10 rounded-xl bg-[#0C4A9E] flex items-center justify-center font-black text-white text-xs shadow-xs">
                                    {initials}
                                </div>
                                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                            </div>
                        </div>
                    ) : null}

                    <div className={`p-3.5 mx-4 my-4 rounded-2xl bg-slate-50 border border-slate-200/80 items-center gap-3 ${
                        sidebarCollapsed ? 'md:hidden flex' : 'flex'
                    }`}>
                        <div className="w-10 h-10 rounded-xl bg-[#0C4A9E] flex items-center justify-center font-black text-white text-xs shadow-xs shrink-0">
                            {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 truncate">{user?.name}</p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                <p className="text-[10px] text-slate-500 truncate font-semibold">{currentBadge?.label}</p>
                            </div>
                        </div>
                    </div>

                    {/* Navigation Items (Role-tailored) */}
                    <nav className={`space-y-6 pb-6 ${sidebarCollapsed ? 'md:px-2 px-4' : 'px-4'}`}>
                        {[...navigationGroups, systemGroup].map((group, gIdx) => (
                            <div key={gIdx} className="space-y-1">
                                <p className={`px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 ${
                                    sidebarCollapsed ? 'md:hidden block' : 'block'
                                }`}>
                                    {group.group}
                                </p>
                                {sidebarCollapsed && (
                                    <div className="hidden md:block my-2 border-t border-slate-200/60" />
                                )}
                                <div className="space-y-1 pt-1">
                                    {group.items.map((item, iIdx) => {
                                        const isTabActive = route().current('dashboard') && currentTab === item.id;
                                        const isActive = item.active || isTabActive;

                                        return (
                                            <Link
                                                key={iIdx}
                                                href={item.href}
                                                onClick={() => handleItemClick(item)}
                                                title={sidebarCollapsed ? item.name : undefined}
                                                className={`flex items-center ${
                                                    sidebarCollapsed ? 'md:justify-center md:px-0 px-3.5 py-2.5' : 'justify-between px-3.5 py-2.5'
                                                } rounded-xl text-xs font-bold transition-all ${
                                                    isActive
                                                        ? 'bg-blue-50 text-[#0C4A9E] border border-blue-200/80 shadow-xs'
                                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                                }`}
                                            >
                                                <div className={`flex items-center ${sidebarCollapsed ? 'md:justify-center' : 'gap-3'}`}>
                                                    <span className={isActive ? 'text-[#0C4A9E]' : 'text-slate-400'}>
                                                        {item.icon}
                                                    </span>
                                                    <span className={sidebarCollapsed ? 'md:hidden inline' : 'inline'}>{item.name}</span>
                                                </div>
                                                {!sidebarCollapsed && item.badge && (
                                                    <span className="flex items-center justify-center shrink-0 ms-2" title={item.badge}>
                                                        {item.badge === 'SOS' ? (
                                                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">SOS</span>
                                                        ) : (
                                                            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                                                        )}
                                                    </span>
                                                )}
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </nav>
                </div>
            </aside>
        </>
    );
}
