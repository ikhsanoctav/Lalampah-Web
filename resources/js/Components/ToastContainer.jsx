import React, { useState, useEffect, useRef } from 'react';
import { usePage } from '@inertiajs/react';

// Custom event dispatcher helper that any component can use
export function triggerToast({ type = 'success', title = '', message = '', duration = 4500 }) {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(
            new CustomEvent('lalampah:toast', {
                detail: {
                    id: Date.now() + '-' + Math.random().toString(36).substring(2, 6),
                    type,
                    title,
                    message,
                    duration,
                    timestamp: Date.now(),
                },
            })
        );
    }
}

export default function ToastContainer() {
    const pageProps = usePage()?.props || {};
    const { flashMessage, verifyResult } = pageProps;
    const [toasts, setToasts] = useState([]);
    const timersRef = useRef({});
    const lastFlashKeyRef = useRef(null);
    const lastVerifyKeyRef = useRef(null);

    const removeToast = (id) => {
        if (timersRef.current[id]) {
            clearTimeout(timersRef.current[id]);
            delete timersRef.current[id];
        }
        setToasts((prev) => (Array.isArray(prev) ? prev.filter((t) => t && t.id !== id) : []));
    };

    // Listen to custom 'lalampah:toast' events from anywhere in the app
    useEffect(() => {
        const handleNewToast = (e) => {
            const newToast = e.detail;
            if (!newToast) return;

            setToasts((prev) => {
                const arr = Array.isArray(prev) ? prev : [];
                return [newToast, ...arr.slice(0, 4)]; // max 5 toasts visible
            });

            if (newToast.duration > 0) {
                timersRef.current[newToast.id] = setTimeout(() => {
                    removeToast(newToast.id);
                }, newToast.duration);
            }
        };

        window.addEventListener('lalampah:toast', handleNewToast);
        return () => {
            window.removeEventListener('lalampah:toast', handleNewToast);
            Object.values(timersRef.current).forEach(clearTimeout);
            timersRef.current = {};
        };
    }, []);

    // Watch Inertia flashMessage props
    useEffect(() => {
        if (flashMessage) {
            const text = typeof flashMessage === 'string' ? flashMessage : flashMessage.text || flashMessage.message;
            const type = flashMessage.type === 'danger' || flashMessage.type === 'error' ? 'error' : (flashMessage.type || 'success');
            const key = `${type}:${text}`;
            if (text && lastFlashKeyRef.current !== key) {
                lastFlashKeyRef.current = key;
                triggerToast({
                    type,
                    title: type === 'error' ? 'Pemberitahuan Sistem' : 'Operasional Berhasil',
                    message: text,
                    duration: 5000,
                });
            }
        } else {
            lastFlashKeyRef.current = null;
        }
    }, [flashMessage]);

    // Watch verifyResult props (from Petugas scanner)
    useEffect(() => {
        if (verifyResult) {
            const key = `${verifyResult.success}:${verifyResult.title}:${verifyResult.message}`;
            if (lastVerifyKeyRef.current !== key) {
                lastVerifyKeyRef.current = key;
                triggerToast({
                    type: verifyResult.success ? 'success' : 'error',
                    title: verifyResult.title || (verifyResult.success ? 'Tiket Sah' : 'Verifikasi Gagal'),
                    message: verifyResult.message || '',
                    duration: 5000,
                });
            }
        } else {
            lastVerifyKeyRef.current = null;
        }
    }, [verifyResult]);

    if (!Array.isArray(toasts) || toasts.length === 0) return null;

    const typeStyles = {
        success: {
            bg: 'bg-white border-emerald-500/80 shadow-emerald-500/10',
            iconBg: 'bg-emerald-100 text-emerald-600',
            badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            bar: 'bg-emerald-500',
            icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 13l4 4L19 7" />
                </svg>
            ),
        },
        info: {
            bg: 'bg-white border-blue-500/80 shadow-blue-500/10',
            iconBg: 'bg-blue-100 text-[#0C4A9E]',
            badgeBg: 'bg-blue-50 text-[#0C4A9E] border-blue-200',
            bar: 'bg-[#0C4A9E]',
            icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
        },
        warning: {
            bg: 'bg-white border-amber-500/80 shadow-amber-500/10',
            iconBg: 'bg-amber-100 text-amber-600',
            badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
            bar: 'bg-amber-500',
            icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
            ),
        },
        error: {
            bg: 'bg-white border-rose-500/80 shadow-rose-500/10',
            iconBg: 'bg-rose-100 text-rose-600',
            badgeBg: 'bg-rose-50 text-rose-800 border-rose-200',
            bar: 'bg-rose-500',
            icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            ),
        },
    };

    const formatTimestamp = (ts) => {
        try {
            if (!ts) return 'Baru saja';
            const d = new Date(ts);
            if (isNaN(d.getTime())) return 'Baru saja';
            return d.toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
            }) + ' WIB';
        } catch (_) {
            return 'Baru saja';
        }
    };

    return (
        <div
            aria-live="assertive"
            className="fixed top-5 right-5 z-[99999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-3 sm:px-0"
        >
            {toasts.map((toast) => {
                if (!toast) return null;
                const style = typeStyles[toast.type] || typeStyles.info;
                return (
                    <div
                        key={toast.id}
                        className={`pointer-events-auto rounded-xl border-l-4 border shadow-xl p-3.5 transition-all duration-300 ease-out transform translate-y-0 opacity-100 animate-in slide-in-from-top-3 overflow-hidden ${style.bg}`}
                    >
                        <div className="flex items-start gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${style.iconBg}`}>
                                {style.icon}
                            </div>
                            <div className="flex-1 min-w-0 pr-1">
                                {toast.title && (
                                    <h4 className="text-xs font-bold text-slate-900 tracking-tight leading-snug">
                                        {toast.title}
                                    </h4>
                                )}
                                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed break-words font-medium">
                                    {toast.message}
                                </p>
                                <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                                    {formatTimestamp(toast.timestamp)}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => removeToast(toast.id)}
                                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md p-1 transition-colors cursor-pointer shrink-0"
                                aria-label="Tutup notifikasi"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Animated Progress Time Bar */}
                        {toast.duration > 0 && (
                            <div className="w-full h-0.5 bg-slate-100 mt-2.5 rounded-full overflow-hidden">
                                <div
                                    className={`h-full ${style.bar}`}
                                    style={{
                                        animation: `toastCountdown ${toast.duration}ms linear forwards`,
                                    }}
                                />
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
