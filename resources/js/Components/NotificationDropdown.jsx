import React, { useState, useEffect, useRef } from 'react';
import { usePage } from '@inertiajs/react';

export default function NotificationDropdown() {
    const pageProps = usePage()?.props || {};
    const auth = pageProps.auth || {};
    const user = auth?.user;
    const [isOpen, setIsOpen] = useState(false);
    const [filter, setFilter] = useState('ALL'); // 'ALL', 'UNREAD'
    const dropdownRef = useRef(null);

    // Initial default notifications with realistic Dishub operational alerts
    const initialItems = [
        {
            id: 'sys-ready',
            type: 'telematics',
            title: 'Sistem Lalampah Siap Operasional',
            message: 'Telematika GPS, integrasi tiket QRIS, dan pemantauan armada Dishub Bandung aktif.',
            time: 'Baru saja',
            timestamp: Date.now(),
            isRead: false,
        },
    ];

    const [notifications, setNotifications] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const saved = localStorage.getItem('lalampah_notifications');
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (Array.isArray(parsed)) {
                        // Bersihkan notifikasi dummy lama (notif-1, notif-2, dst)
                        const cleaned = parsed.filter((item) => item && !String(item.id).startsWith('notif-'));
                        if (cleaned.length > 0) return cleaned;
                    }
                }
            } catch (e) {
                console.error('Failed to parse lalampah_notifications:', e);
            }
        }
        return initialItems;
    });

    const safeNotifications = Array.isArray(notifications) ? notifications : initialItems;

    // Save to localStorage whenever notifications change
    useEffect(() => {
        if (typeof window !== 'undefined') {
            try {
                localStorage.setItem('lalampah_notifications', JSON.stringify(safeNotifications));
            } catch (e) {
                console.error(e);
            }
        }
    }, [safeNotifications]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Listen to custom notification events dispatched from transactions or live polling
    useEffect(() => {
        const handleCustomNotif = (e) => {
            const detail = e.detail;
            if (!detail) return;
            const newEntry = {
                id: 'notif-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5),
                type: detail.type || 'info',
                title: detail.title || 'Pemberitahuan Sistem',
                message: detail.message || '',
                time: 'Baru saja',
                timestamp: Date.now(),
                isRead: false,
            };
            setNotifications((prev) => {
                const arr = Array.isArray(prev) ? prev : initialItems;
                return [newEntry, ...arr.slice(0, 19)];
            });
        };

        window.addEventListener('lalampah:notification', handleCustomNotif);
        return () => window.removeEventListener('lalampah:notification', handleCustomNotif);
    }, []);

    const unreadCount = safeNotifications.filter((n) => n && !n.isRead).length;

    const markAllAsRead = () => {
        setNotifications((prev) => {
            const arr = Array.isArray(prev) ? prev : [];
            return arr.map((n) => ({ ...n, isRead: true }));
        });
    };

    const markAsRead = (id) => {
        setNotifications((prev) => {
            const arr = Array.isArray(prev) ? prev : [];
            return arr.map((n) => (n.id === id ? { ...n, isRead: true } : n));
        });
    };

    const clearAll = () => {
        setNotifications([]);
    };

    const filteredNotifications = filter === 'UNREAD' 
        ? safeNotifications.filter((n) => n && !n.isRead) 
        : safeNotifications;

    const getIconForType = (type) => {
        switch (type) {
            case 'tap_in':
                return (
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                        </svg>
                    </div>
                );
            case 'proximity':
            case 'arrival':
                return (
                    <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                    </div>
                );
            case 'transit_valid':
                return (
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#0C4A9E] flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                        </svg>
                    </div>
                );
            case 'duty_start':
                return (
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                    </div>
                );
            case 'sos':
                return (
                    <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                );
            default:
                return (
                    <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                        </svg>
                    </div>
                );
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            {/* Bell Trigger Button */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`relative p-2 rounded-xl border transition-all cursor-pointer focus:outline-none ${
                    isOpen
                        ? 'bg-blue-50 border-[#0C4A9E] text-[#0C4A9E] ring-2 ring-[#0C4A9E]/20'
                        : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
                }`}
                title="Pemberitahuan & Notifikasi Operasional"
                aria-label="Notifikasi Operasional"
            >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.8}
                        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                </svg>

                {/* Animated Unread Counter Badge */}
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-black text-white shadow-xs">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                        <span className="relative">{unreadCount > 9 ? '9+' : unreadCount}</span>
                    </span>
                )}
            </button>

            {/* Notification Dropdown Panel */}
            {isOpen && (
                <div className="absolute right-0 mt-2 w-[340px] sm:w-[380px] bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                    {/* Header */}
                    <div className="p-3.5 sm:p-4 bg-gradient-to-r from-slate-900 to-[#0C4A9E] text-white flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                            <h3 className="text-xs sm:text-sm font-bold tracking-tight">
                                Notifikasi Operasional
                            </h3>
                            {unreadCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white font-mono font-bold text-[10px]">
                                    {unreadCount} baru
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-2.5">
                            {unreadCount > 0 && (
                                <button
                                    type="button"
                                    onClick={markAllAsRead}
                                    className="text-[11px] font-semibold text-blue-200 hover:text-white transition-colors cursor-pointer"
                                >
                                    Tandai Dibaca
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    setNotifications([]);
                                    try { localStorage.removeItem('lalampah_notifications'); } catch (_) {}
                                }}
                                className="text-[11px] font-semibold text-blue-300 hover:text-rose-300 transition-colors cursor-pointer"
                                title="Hapus riwayat notifikasi"
                            >
                                Bersihkan
                            </button>
                        </div>
                    </div>

                    {/* Filter Tabs */}
                    <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setFilter('ALL')}
                                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                                    filter === 'ALL'
                                        ? 'bg-[#0C4A9E] text-white shadow-2xs'
                                        : 'bg-white text-slate-600 hover:bg-slate-200/70 border border-slate-200'
                                }`}
                            >
                                Semua ({safeNotifications.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setFilter('UNREAD')}
                                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                                    filter === 'UNREAD'
                                        ? 'bg-[#0C4A9E] text-white shadow-2xs'
                                        : 'bg-white text-slate-600 hover:bg-slate-200/70 border border-slate-200'
                                }`}
                            >
                                Belum Dibaca ({unreadCount})
                            </button>
                        </div>

                        {safeNotifications.length > 0 && (
                            <button
                                type="button"
                                onClick={clearAll}
                                className="text-[10px] text-slate-400 hover:text-rose-600 font-medium transition-colors cursor-pointer"
                            >
                                Bersihkan
                            </button>
                        )}
                    </div>

                    {/* Notification Items List */}
                    <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
                        {filteredNotifications.length === 0 ? (
                            <div className="p-8 text-center space-y-2">
                                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto text-xl">
                                    📭
                                </div>
                                <p className="text-xs font-semibold text-slate-700">Tidak Ada Notifikasi</p>
                                <p className="text-[11px] text-slate-400">
                                    {filter === 'UNREAD'
                                        ? 'Semua notifikasi operasional telah Anda baca.'
                                        : 'Belum ada notifikasi baru dari sistem Dishub.'}
                                </p>
                            </div>
                        ) : (
                            filteredNotifications.map((n) => (
                                <div
                                    key={n.id}
                                    onClick={() => markAsRead(n.id)}
                                    className={`p-3.5 transition-colors cursor-pointer flex items-start gap-3 ${
                                        !n.isRead ? 'bg-blue-50/40 hover:bg-blue-50/70' : 'bg-white hover:bg-slate-50'
                                    }`}
                                >
                                    {getIconForType(n.type)}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-1">
                                            <h4 className="text-xs font-bold text-slate-900 truncate">
                                                {n.title}
                                            </h4>
                                            {!n.isRead && (
                                                <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                                            )}
                                        </div>
                                        <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                                            {n.message}
                                        </p>
                                        <span className="text-[10px] font-mono text-slate-400 mt-1 block">
                                            {n.time || 'Baru saja'}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer Info */}
                    <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-center">
                        <span className="text-[10px] text-slate-400 font-medium">
                            Pusat Komando & Telematika Real-time Dishub Bandung
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
