import React from 'react';

export default function Pagination({
    currentPage = 1,
    totalItems = 0,
    pageSize = 5,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [5, 10, 20],
    className = '',
}) {
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(1, currentPage), totalPages);

    const fromItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const toItem = Math.min(safePage * pageSize, totalItems);

    const handlePageClick = (page) => {
        if (page < 1 || page > totalPages || page === safePage) return;
        if (onPageChange) onPageChange(page);
    };

    // Generate page numbers array (with ellipsis if large)
    const getPageNumbers = () => {
        const pages = [];
        if (totalPages <= 7) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
        } else {
            if (safePage <= 4) {
                pages.push(1, 2, 3, 4, 5, '...', totalPages);
            } else if (safePage >= totalPages - 3) {
                pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
            } else {
                pages.push(1, '...', safePage - 1, safePage, safePage + 1, '...', totalPages);
            }
        }
        return pages;
    };

    return (
        <div className={`px-4 sm:px-5 py-3.5 bg-white border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs ${className}`}>
            {/* Info Summary */}
            <div className="flex items-center gap-3 text-slate-500">
                <span>
                    Menampilkan <strong className="text-slate-800 font-bold">{fromItem}</strong> - <strong className="text-slate-800 font-bold">{toItem}</strong> dari <strong className="text-slate-800 font-bold">{totalItems}</strong> data
                </span>

                {onPageSizeChange && (
                    <div className="flex items-center gap-1.5 pl-3 border-l border-slate-200">
                        <span className="text-[11px] text-slate-400">Baris:</span>
                        <select
                            value={pageSize}
                            onChange={(e) => {
                                onPageSizeChange(Number(e.target.value));
                                if (onPageChange) onPageChange(1);
                            }}
                            className="text-xs py-1 px-2 pr-6 rounded-md border border-slate-200 bg-slate-50 text-slate-700 font-medium focus:ring-1 focus:ring-[#0C4A9E] focus:border-[#0C4A9E]"
                        >
                            {pageSizeOptions.map((opt) => (
                                <option key={opt} value={opt}>
                                    {opt} / hal
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* Pagination Controls & Page Numbers */}
            <div className="flex items-center gap-1">
                {/* Previous Button */}
                <button
                    type="button"
                    onClick={() => handlePageClick(safePage - 1)}
                    disabled={safePage <= 1}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        safePage <= 1
                            ? 'bg-slate-50 text-slate-300 cursor-not-allowed border border-slate-100'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs hover:text-[#0C4A9E]'
                    }`}
                    title="Halaman Sebelumnya"
                >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    <span className="hidden sm:inline">Sebelumnya</span>
                </button>

                {/* Page Numbers */}
                <div className="flex items-center gap-1">
                    {getPageNumbers().map((num, idx) => {
                        if (num === '...') {
                            return (
                                <span key={`ellipsis-${idx}`} className="px-2 py-1 text-slate-400 font-bold">
                                    &hellip;
                                </span>
                            );
                        }

                        const isActive = num === safePage;
                        return (
                            <button
                                key={`page-${num}`}
                                type="button"
                                onClick={() => handlePageClick(num)}
                                className={`min-w-8 h-8 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center ${
                                    isActive
                                        ? 'bg-[#0C4A9E] text-white shadow-2xs'
                                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 hover:text-[#0C4A9E]'
                                }`}
                                aria-current={isActive ? 'page' : undefined}
                            >
                                {num}
                            </button>
                        );
                    })}
                </div>

                {/* Next Button */}
                <button
                    type="button"
                    onClick={() => handlePageClick(safePage + 1)}
                    disabled={safePage >= totalPages}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        safePage >= totalPages
                            ? 'bg-slate-50 text-slate-300 cursor-not-allowed border border-slate-100'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs hover:text-[#0C4A9E]'
                    }`}
                    title="Halaman Selanjutnya"
                >
                    <span className="hidden sm:inline">Selanjutnya</span>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            </div>
        </div>
    );
}

