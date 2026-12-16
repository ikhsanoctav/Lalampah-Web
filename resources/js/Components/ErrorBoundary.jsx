import React from 'react';

export default class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({ errorInfo });
        console.error('Lalampah UI Error caught by boundary:', error, errorInfo);
    }

    handleReload = () => {
        if (typeof window !== 'undefined') {
            window.location.hash = '';
            window.location.reload();
        }
    };

    handleResetStorage = () => {
        if (typeof window !== 'undefined') {
            try {
                localStorage.removeItem('lalampah_notifications');
                localStorage.removeItem('lalampah_sidebar_collapsed');
            } catch (_) {}
            window.location.hash = '';
            window.location.reload();
        }
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-800">
                    <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200/80 shadow-xl p-6 sm:p-8 text-center space-y-4">
                        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto text-3xl shadow-xs">
                            ⚠️
                        </div>
                        <div className="space-y-1">
                            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                                Terjadi Kendala Tampilan
                            </h2>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                Antarmuka sistem mendeteksi inkonsistensi data pada sesi ini. Anda dapat menyegarkan halaman atau mereset cache lokal.
                            </p>
                        </div>

                        {this.state.error && (
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-left overflow-x-auto">
                                <p className="text-[11px] font-mono text-rose-600 font-semibold break-all">
                                    {this.state.error.toString()}
                                </p>
                            </div>
                        )}

                        <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                            <button
                                type="button"
                                onClick={this.handleReload}
                                className="w-full py-2.5 px-4 rounded-xl bg-[#0C4A9E] hover:bg-[#093a7d] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                            >
                                🔄 Muat Ulang Halaman
                            </button>
                            <button
                                type="button"
                                onClick={this.handleResetStorage}
                                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all border border-slate-200 cursor-pointer"
                            >
                                🧹 Bersihkan Cache & Reset
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
