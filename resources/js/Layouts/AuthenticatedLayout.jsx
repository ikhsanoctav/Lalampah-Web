import Sidebar from '@/Components/Sidebar';
import Topbar from '@/Components/Topbar';
import ToastContainer from '@/Components/ToastContainer';
import ErrorBoundary from '@/Components/ErrorBoundary';
import { usePage } from '@inertiajs/react';
import { useState, useEffect } from 'react';

export default function AuthenticatedLayout({
    header,
    currentTab = 'overview',
    onTabChange,
    user: userProp,
    role: roleProp,
    children,
}) {
    const pageUser = usePage()?.props?.auth?.user;
    const user = userProp || pageUser;
    const activeRole = roleProp || user?.role || 'penumpang';
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [currentTime, setCurrentTime] = useState('');

    // Persist sidebar collapsed state in localStorage
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                return localStorage.getItem('lalampah_sidebar_collapsed') === 'true';
            } catch (_) {
                return false;
            }
        }
        return false;
    });

    const toggleSidebarCollapsed = () => {
        setSidebarCollapsed((prev) => {
            const next = !prev;
            if (typeof window !== 'undefined') {
                try {
                    localStorage.setItem('lalampah_sidebar_collapsed', String(next));
                } catch (_) {}
            }
            return next;
        });
    };

    useEffect(() => {
        const updateClock = () => {
            const now = new Date();
            setCurrentTime(
                now.toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    timeZone: 'Asia/Jakarta',
                }) + ' WIB'
            );
        };
        updateClock();
        const timer = setInterval(updateClock, 1000);
        return () => clearInterval(timer);
    }, []);

    const roleBadges = {
        superadmin: {
            label: 'Dishub Bandung (Admin)',
            bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
            dot: 'bg-emerald-500',
        },
        operator: {
            label: 'Operator DAMRI',
            bg: 'bg-blue-50 text-[#0C4A9E] border-blue-200',
            dot: 'bg-blue-600',
        },
        petugas: {
            label: 'Petugas Halte / Verifikator',
            bg: 'bg-amber-50 text-amber-800 border-amber-200',
            dot: 'bg-amber-500',
        },
        pengemudi: {
            label: 'Pengemudi Bus / Supir',
            bg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
            dot: 'bg-indigo-500',
        },
        penumpang: {
            label: 'Penumpang Transit',
            bg: 'bg-slate-100 text-slate-700 border-slate-200',
            dot: 'bg-slate-400',
        },
    };

    const currentBadge = roleBadges[activeRole] || roleBadges.penumpang;

    const initials = (user?.name || 'U')
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return (
        <ErrorBoundary>
            <div className="h-[100dvh] overflow-hidden bg-slate-50 flex flex-col font-sans antialiased text-slate-800">
                {/* Global Toast Notifications */}
                <ToastContainer />

                {/* Top Mobility Accent Stripe */}
                <div className="bg-gradient-to-r from-[#0C4A9E] via-[#1EA75A] to-[#F59E0B] h-1 w-full shrink-0 z-50" />

                <div className="flex-1 flex overflow-hidden min-h-0">
                    {/* 1. SEPARATED COMPONENT: SIDEBAR (FIXED DESKTOP WITH COLLAPSIBLE SUPPORT) */}
                    <Sidebar
                        sidebarOpen={sidebarOpen}
                        setSidebarOpen={setSidebarOpen}
                        sidebarCollapsed={sidebarCollapsed}
                        onToggleCollapse={toggleSidebarCollapsed}
                        user={user}
                        currentBadge={currentBadge}
                        initials={initials}
                        currentTab={currentTab}
                        onTabChange={onTabChange}
                    />

                    {/* 2. MAIN CONTENT VIEW WITH SEPARATED TOPBAR (INDEPENDENT SCROLL) */}
                    <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto">
                        {/* SEPARATED COMPONENT: TOPBAR */}
                        <Topbar
                            setSidebarOpen={setSidebarOpen}
                            sidebarCollapsed={sidebarCollapsed}
                            onToggleCollapse={toggleSidebarCollapsed}
                            user={user}
                            role={activeRole}
                            currentBadge={currentBadge}
                            initials={initials}
                            currentTime={currentTime}
                            currentTab={currentTab}
                        />

                        {/* Subheader / Page Header (Compact & Crisp) */}
                        {header && (
                            <div className="bg-white border-b border-slate-200/80 px-3 sm:px-4 lg:px-6 py-2.5 sm:py-3 shadow-xs">
                                {header}
                            </div>
                        )}

                        {/* Content View Area (Compact & Information-Dense) */}
                        <main className="flex-1 p-2.5 sm:p-4 lg:p-5 pb-8 bg-slate-50/70 min-w-0">
                            <ErrorBoundary>
                                {children}
                            </ErrorBoundary>
                        </main>

                        {/* Global Footer (Compact) */}
                        <footer className="bg-white border-t border-slate-200 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5">
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-1.5 text-[11px] text-slate-500">
                                <div className="flex items-center gap-1.5">
                                    <span className="font-extrabold text-[#0C4A9E]">LALAMPAH</span>
                                    <span>•</span>
                                    <span>Layanan Lacak Mobilitas Pangangkutan Harian Kota Bandung</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="font-medium text-slate-700">Dishub Bandung</span>
                                    <span>•</span>
                                    <span>DAMRI Bandung</span>
                                    <span>•</span>
                                    <span>Trans Metro Pasundan</span>
                                </div>
                            </div>
                        </footer>
                    </div>
                </div>
            </div>
        </ErrorBoundary>
    );
}
