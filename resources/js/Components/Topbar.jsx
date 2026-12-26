import Dropdown from '@/Components/Dropdown';
import NotificationDropdown from '@/Components/NotificationDropdown';

export default function Topbar({
    setSidebarOpen,
    user,
    role: roleProp,
    currentBadge,
    initials,
    currentTime,
    currentTab = 'overview',
}) {
    const role = roleProp || user?.role || 'penumpang';

    const roleLabels = {
        superadmin: 'Dishub Bandung',
        operator: 'Operator DAMRI',
        petugas: 'Petugas Halte',
        pengemudi: 'Pengemudi Bus',
        penumpang: 'Warga Komuter',
    };

    const tabLabels = {
        overview: 'Ringkasan Eksekutif',
        armada: 'Monitoring Armada GPS',
        koridor: 'Manajemen Koridor (GIS)',
        halte: 'Editor Halte GIS',
        audit_tiket: 'Audit Tiket QRIS',
        transaksi_harian: 'Transaksi Harian',
        cms_berita: 'Siaran Berita & Darurat',
        users: 'Manajemen Akun',
        manajemen_bus: 'Inventaris Bus & Supir',
        laporan_ritase: 'Laporan Ritase & BTS',
        scanner: 'Verifikator Tiket Loket',
        catat_penumpang: 'Catat Penumpang Khusus',
        laporan_shift: 'Laporan Shift Halte',
        rekap_shift: 'Rekapitulasi Shift',
        driver_cockpit: 'Cockpit Telematika Supir',
        qris_display: 'Layar QRIS Penumpang',
        riwayat_tarikan: 'Riwayat Tarikan Bus',
        panic_sos: 'Protokol Darurat SOS',
        jadwal_tugas: 'Jadwal Penugasan',
        scan_bus: 'Scan Barcode Bus',
        tiket_aktif: 'Tiket Digital QRIS',
        beli_tiket: 'Beli Tiket Perjalanan',
        riwayat: 'Riwayat Transaksi',
        riwayat_tiket: 'Riwayat Perjalanan',
        peta_transit: 'Peta Live Posisi Bus',
        peta_halte: 'Peta Halte & Armada',
        profil: 'Profil Akun',
    };

    const activeTabTitle = tabLabels[currentTab] || (currentTab ? currentTab.replace(/_/g, ' ') : 'Pusat Kendali');

    return (
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between shadow-xs">
            {/* Left: Mobile Drawer Trigger & Clean Contextual Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
                {/* Mobile Drawer Trigger (Mobile Only) */}
                <button
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
                    aria-label="Buka Menu Sidebar"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>

                {/* Contextual Breadcrumb: No Repetitive Text */}
                <div className="flex items-center gap-2 text-xs min-w-0">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#0C4A9E] font-bold text-[11px] border border-blue-200/80 uppercase tracking-wider shrink-0">
                        {roleLabels[role] || 'Lalampah'}
                    </span>
                    <span className="text-slate-300 shrink-0">/</span>
                    <h2 className="font-extrabold text-[#0D1B34] text-xs sm:text-sm tracking-tight truncate capitalize">
                        {activeTabTitle}
                    </h2>
                </div>
            </div>

            {/* Right: Live Clock, Status Beacon, User Menu */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                {/* Live Clock with SVG Icon */}
                <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-mono font-bold text-slate-700">
                    <svg className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{currentTime || '00:00:00 WIB'}</span>
                </div>

                {/* Live GPS Telematics Beacon */}
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-xs font-bold text-emerald-800">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <span className="hidden md:inline">Telematika:</span>
                    <span>Online</span>
                </div>

                {/* Notification Dropdown Panel (Role-Based) */}
                <NotificationDropdown role={role} />

                {/* User Profile Dropdown */}
                <div className="relative">
                    <Dropdown>
                        <Dropdown.Trigger>
                            <button
                                type="button"
                                className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all focus:outline-none shadow-xs"
                            >
                                <div className="w-7 h-7 rounded-lg bg-[#0C4A9E] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                                    {initials}
                                </div>
                                <div className="text-left hidden sm:block max-w-[130px]">
                                    <p className="text-xs font-bold text-slate-800 leading-none truncate">{user?.name}</p>
                                    <p className="text-[10px] text-slate-400 mt-1 leading-none truncate">{currentBadge?.label}</p>
                                </div>
                                <svg className="w-3.5 h-3.5 text-slate-400 ms-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>
                        </Dropdown.Trigger>

                        <Dropdown.Content contentClasses="py-1 bg-white border border-slate-200 shadow-xl rounded-xl">
                            <div className="px-4 py-2 border-b border-slate-100">
                                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Pengguna Aktif</p>
                                <p className="text-xs font-bold text-slate-900 truncate mt-0.5">{user?.name}</p>
                                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                            </div>

                            <Dropdown.Link href={route('profile.edit')} className="text-xs text-slate-700 hover:text-[#0C4A9E] hover:bg-slate-50">
                                Pengaturan Profil
                            </Dropdown.Link>
                            <Dropdown.Link
                                href={route('logout')}
                                method="post"
                                as="button"
                                className="text-xs font-semibold text-rose-600 hover:bg-rose-50"
                            >
                                Keluar Akun
                            </Dropdown.Link>
                        </Dropdown.Content>
                    </Dropdown>
                </div>
            </div>
        </header>
    );
}
