import React, { useEffect } from 'react';

/**
 * Reusable in-app confirmation modal replacing native browser confirm() dialogs.
 */
export default function ConfirmModal({
    show = false,
    title = 'Konfirmasi Tindakan',
    message = '',
    confirmLabel = 'Ya, Lanjutkan',
    cancelLabel = 'Batal',
    variant = 'danger', // 'danger' | 'warning' | 'primary'
    onConfirm,
    onCancel,
}) {
    useEffect(() => {
        if (!show) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onCancel?.();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [show, onCancel]);

    if (!show) return null;

    const styles = {
        danger: {
            iconBg: 'bg-rose-100 text-rose-600',
            confirmBtn: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20',
        },
        warning: {
            iconBg: 'bg-amber-100 text-amber-600',
            confirmBtn: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20',
        },
        primary: {
            iconBg: 'bg-[#E8F1FC] text-[#0C4A9E]',
            confirmBtn: 'bg-[#0C4A9E] hover:bg-[#093570] text-white shadow-[#0C4A9E]/20',
        },
    }[variant] || {
        iconBg: 'bg-rose-100 text-rose-600',
        confirmBtn: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20',
    };

    return (
        <div
            className="fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={(e) => {
                if (e.target === e.currentTarget) onCancel?.();
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
        >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 sm:p-6 space-y-4">
                <div className="flex items-start gap-3.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${styles.iconBg}`}>
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 id="confirm-modal-title" className="text-sm font-extrabold text-slate-900">
                            {title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed whitespace-pre-line">
                            {message}
                        </p>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className={`px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer ${styles.confirmBtn}`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
