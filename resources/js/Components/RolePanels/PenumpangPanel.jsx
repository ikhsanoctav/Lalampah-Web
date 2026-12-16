import RealTimeTransitMap from '@/Components/RealTimeTransitMap';
import { getRouteEndpoints } from '@/Utils/busUtils';
import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export default function PenumpangPanel({
    user,
    activeTab,
    setActiveTab,
    routes = [],
    buses = [],
    stops = [],
    news = [],
    campaigns = [],
    userTickets = [],
    flashMessage,
    onTabChange,
    onSelectBus,
}) {
    const [selectedRouteId, setSelectedRouteId] = useState(routes[0]?.id || 1);
    const [paymentMethod, setPaymentMethod] = useState('QRIS Dinamis (Bank bjb)');
    const [remainingSeconds, setRemainingSeconds] = useState(7200); // 2 Jam (120 menit)
    const [selectedBusForPayment, setSelectedBusForPayment] = useState(buses[0] || null);
    const [scanPaymentMethod, setScanPaymentMethod] = useState('QRIS Dinamis (Bank bjb)');
    const [busSearchQuery, setBusSearchQuery] = useState('');

    const allowedTabs = ['scan_bus', 'tiket_aktif', 'beli_tiket', 'riwayat_tiket', 'peta_transit', 'koridor', 'cms_berita'];
    const currentTab = allowedTabs.includes(activeTab) ? activeTab : 'tiket_aktif';

    // Carousel Banner Promo Penumpang
    const activeBanners = campaigns.filter((c) => c.is_active);
    const [pnpCarouselIndex, setPnpCarouselIndex] = useState(0);

    useEffect(() => {
        if (activeBanners.length <= 1) return;
        const timer = setInterval(() => {
            setPnpCarouselIndex((prev) => (prev + 1) % activeBanners.length);
        }, 5000);
        return () => clearInterval(timer);
    }, [activeBanners.length]);

    const currentPnpBanner = activeBanners[pnpCarouselIndex] || activeBanners[0];

    useEffect(() => {
        if (buses.length > 0 && !selectedBusForPayment) {
            setSelectedBusForPayment(buses[0]);
        }
    }, [buses, selectedBusForPayment]);

    // Filter tickets
    const activeTicket = userTickets.find((t) => t.status === 'active' || t.status === 'in_trip') || userTickets[0] || null;
    const pastTickets = userTickets.filter((t) => t.status !== 'active' && t.status !== 'in_trip');

    // Live countdown timer for active ticket
    useEffect(() => {
        if (!activeTicket || !activeTicket.valid_until) return;

        const calculateRemaining = () => {
            const expiry = new Date(activeTicket.valid_until).getTime();
            const now = new Date().getTime();
            const diff = Math.max(0, Math.floor((expiry - now) / 1000));
            setRemainingSeconds(diff);
        };

        calculateRemaining();
        const interval = setInterval(calculateRemaining, 1000);
        return () => clearInterval(interval);
    }, [activeTicket]);

    const formatCountdown = (totalSecs) => {
        const hours = Math.floor(totalSecs / 3600);
        const mins = Math.floor((totalSecs % 3600) / 60);
        const secs = totalSecs % 60;
        return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    const handlePurchase = (e) => {
        e.preventDefault();
        router.post(
            route('web.tickets.purchase'),
            {
                transit_route_id: selectedRouteId,
                payment_method: paymentMethod,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (onTabChange) onTabChange('tiket_aktif');
                    if (setActiveTab) setActiveTab('tiket_aktif');
                },
            }
        );
    };

    const handlePayBusBarcode = (busToPay) => {
        const targetBus = busToPay || selectedBusForPayment || buses[0];
        if (!targetBus) return;

        router.post(
            route('web.tickets.pay_bus_barcode'),
            {
                bus_id: targetBus.id,
                payment_method: scanPaymentMethod,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (onTabChange) onTabChange('tiket_aktif');
                    if (setActiveTab) setActiveTab('tiket_aktif');
                },
            }
        );
    };

    return (
        <div className="space-y-3">
            {/* Flash Message Banner */}
            {flashMessage && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between shadow-xs">
                    <div className="flex items-center gap-2">
                        <span>✅</span>
                        <span>{flashMessage.text}</span>
                    </div>
                </div>
            )}

            {/* CAROUSEL BANNER PROMOSI & KAMPANYE PENUMPANG */}
            {currentPnpBanner && (
                <div
                    className="relative overflow-hidden rounded-2xl p-4 sm:p-5 text-white shadow-md transition-all duration-300"
                    style={{
                        background: `linear-gradient(135deg, ${currentPnpBanner.bg_color_start || '#0A3B80'}, ${currentPnpBanner.bg_color_end || '#1E60B5'})`
                    }}
                >
                    <div
                        className="absolute right-0 top-0 bottom-0 w-36 opacity-10 bg-white pointer-events-none"
                        style={{ clipPath: 'polygon(40% 0%, 100% 30%, 100% 100%, 0% 100%)' }}
                    />
                    <div className="relative z-10 space-y-1 max-w-xl">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md bg-[#FBBF24] text-[#0F172A] font-black text-[10px] tracking-wide uppercase">
                                {currentPnpBanner.badge_text || 'AYO NAIK BUS'}
                            </span>
                            {currentPnpBanner.tag && (
                                <span className="text-[11px] font-bold text-slate-200">{currentPnpBanner.tag}</span>
                            )}
                            {currentPnpBanner.target_route_code && (
                                <span className="px-2 py-0.5 rounded bg-white/20 text-white text-[10px] font-semibold">
                                    Koridor {currentPnpBanner.target_route_code}
                                </span>
                            )}
                        </div>
                        <h4 className="text-base sm:text-lg font-black text-white">{currentPnpBanner.title}</h4>
                        <p className="text-xs text-blue-100">{currentPnpBanner.description}</p>
                    </div>

                    {/* Dots Carousel jika banner > 1 */}
                    {activeBanners.length > 1 && (
                        <div className="absolute right-4 bottom-3 z-20 flex items-center gap-1.5">
                            {activeBanners.map((_, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setPnpCarouselIndex(idx)}
                                    className={`rounded-full transition-all cursor-pointer ${
                                        pnpCarouselIndex === idx ? 'w-4 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/40'
                                    }`}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* TAB: SCAN BARCODE DI BUS (1 BIS 1 BARCODE PEMBAYARAN) */}
            {currentTab === 'scan_bus' && (
                <div className="space-y-4 max-w-4xl mx-auto">
                    {/* Header Banner */}
                    <div className="bg-gradient-to-r from-[#0C4A9E] to-blue-800 rounded-2xl p-5 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-900 font-black text-[10px] tracking-wide uppercase">
                                    1 BIS 1 BARCODE
                                </span>
                                <span className="text-blue-200 text-xs font-semibold">
                                    Pembayaran Non-Tunai di Armada
                                </span>
                            </div>
                            <h3 className="text-lg sm:text-xl font-black tracking-tight">
                                Scan Barcode Pembayaran di Bus
                            </h3>
                            <p className="text-xs text-blue-100 max-w-xl">
                                Setiap 1 unit bus resmi Kota Bandung memiliki 1 barcode pembayaran unik yang tertempel di kaca pintu masuk atau dekat tempat duduk pengemudi.
                            </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => {
                                    if (onTabChange) onTabChange('tiket_aktif');
                                    if (setActiveTab) setActiveTab('tiket_aktif');
                                }}
                                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20"
                            >
                                Lihat Tiket Aktif Saya
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {/* Kolom Kiri: Pilih Armada Bus yang Sedang Dinaiki (7 Cols) */}
                        <div className="lg:col-span-7 space-y-3">
                            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3">
                                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                                    <div>
                                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                                            Pilih Armada yang Sedang Anda Naiki
                                        </h4>
                                        <p className="text-[11px] text-slate-500">
                                            Cocokkan nomor plat bus di stiker armada dengan daftar berikut
                                        </p>
                                    </div>
                                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#0C4A9E] border border-blue-200">
                                        {buses.length} Armada Aktif
                                    </span>
                                </div>

                                {/* Search Bar Plat Bus */}
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={busSearchQuery}
                                        onChange={(e) => setBusSearchQuery(e.target.value)}
                                        placeholder="Cari plat nomor (cth: D 7812 AB) atau supir..."
                                        className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50/70 focus:bg-white focus:ring-2 focus:ring-[#0C4A9E] focus:border-[#0C4A9E]"
                                    />
                                    <svg className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>

                                {/* List Armada Bus Cards */}
                                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                                    {buses
                                        .filter((b) => {
                                            const q = busSearchQuery.toLowerCase();
                                            return (
                                                !q ||
                                                b.plate_number?.toLowerCase().includes(q) ||
                                                b.driver_name?.toLowerCase().includes(q) ||
                                                b.route?.name?.toLowerCase().includes(q) ||
                                                b.operator_name?.toLowerCase().includes(q)
                                            );
                                        })
                                        .map((bus) => {
                                            const isSelected = selectedBusForPayment?.id === bus.id;
                                            return (
                                                <div
                                                    key={bus.id}
                                                    onClick={() => setSelectedBusForPayment(bus)}
                                                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                                        isSelected
                                                            ? 'border-[#0C4A9E] bg-blue-50/50 shadow-xs ring-1 ring-[#0C4A9E]'
                                                            : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/60'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                                                            isSelected ? 'bg-[#0C4A9E] text-white' : 'bg-slate-100 text-slate-700'
                                                        }`}>
                                                            🚌
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span className="font-mono font-black text-xs sm:text-sm text-slate-900">
                                                                    {bus.plate_number}
                                                                </span>
                                                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-600">
                                                                    {bus.operator_name || 'TMB/DAMRI'}
                                                                </span>
                                                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                                    {bus.status === 'active' ? '● Beroperasi' : '○ Standby'}
                                                                </span>
                                                            </div>
                                                            {/* Jurusan Asal -> Tujuan */}
                                                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mt-0.5">
                                                                <span className="text-blue-700 truncate max-w-[120px]">{bus.route?.origin || 'Asal'}</span>
                                                                <span className="text-[#0C4A9E] font-black">&rarr;</span>
                                                                <span className="text-blue-700 truncate max-w-[120px]">{bus.route?.destination || 'Tujuan'}</span>
                                                            </div>
                                                            <p className="text-[10px] text-slate-400 mt-0.5">
                                                                Koridor {bus.route?.code} &bull; Supir: <strong>{bus.driver_name || 'Petugas'}</strong>
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="text-right shrink-0">
                                                        <span className="font-mono font-bold text-xs sm:text-sm text-[#0C4A9E] block">
                                                            Rp {Number(bus.route?.fare || 5000).toLocaleString('id-ID')}
                                                        </span>
                                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-1 ${
                                                            isSelected ? 'bg-[#0C4A9E] text-white' : 'bg-slate-100 text-slate-600'
                                                        }`}>
                                                            {isSelected ? 'Dipilih' : 'Pilih'}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                </div>
                            </div>

                            {/* Petunjuk Stiker Bus */}
                            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs space-y-1">
                                <div className="flex items-center gap-1.5 font-bold">
                                    <span>💡</span>
                                    <span>Di mana menemukan barcode di dalam bus?</span>
                                </div>
                                <p className="text-[11px] text-amber-800 leading-relaxed">
                                    Stiker Barcode resmi Lalampah tertempel di samping pintu masuk bus (area tap-in), kaca pembatas supir, atau di layar dashboard monitor pengemudi.
                                </p>
                            </div>
                        </div>

                        {/* Kolom Kanan: Rincian Pembayaran Barcode Bus Terpilih (5 Cols) */}
                        <div className="lg:col-span-5 space-y-3">
                            {selectedBusForPayment ? (
                                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                                    <div className="border-b border-slate-100 pb-3 text-center">
                                        <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#0C4A9E] font-black text-[10px] tracking-wider uppercase inline-block mb-1">
                                            1 BIS 1 BARCODE TRAYEK RESMI
                                        </span>
                                        <h4 className="font-mono font-black text-xl text-slate-900">
                                            {selectedBusForPayment.plate_number}
                                        </h4>
                                        <p className="text-xs text-slate-500">
                                            {selectedBusForPayment.operator_name || 'Trans Metro Bandung'} &bull; Koridor {selectedBusForPayment.route?.code}
                                        </p>
                                    </div>

                                    {/* Box Jurusan Asal -> Tujuan */}
                                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-3 text-center space-y-1">
                                        <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
                                            Arah Trayek Jurusan Bus Ini:
                                        </span>
                                        <div className="flex items-center justify-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
                                            <span className="text-blue-800">{selectedBusForPayment.route?.origin || 'Pemberangkatan'}</span>
                                            <span className="text-[#0C4A9E] font-black text-lg">&rarr;</span>
                                            <span className="text-blue-800">{selectedBusForPayment.route?.destination || 'Terminus Tujuan'}</span>
                                        </div>
                                    </div>

                                    {/* QR Code Preview Bus Ini */}
                                    <div className="bg-slate-50 border-2 border-slate-900 rounded-2xl p-4 text-center space-y-2">
                                        <div className="relative inline-block bg-white p-2 rounded-xl shadow-xs border border-slate-200">
                                            {(() => {
                                                const { origin: qrOrigin, destination: qrDest } = getRouteEndpoints(selectedBusForPayment.route);
                                                return (
                                                    <img
                                                        src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=2&data=${encodeURIComponent(
                                                            `LALAMPAH-BUS:${selectedBusForPayment.id}:${selectedBusForPayment.plate_number}:${selectedBusForPayment.route?.code || 'TMB-01'}:${qrOrigin}:${qrDest}:${selectedBusForPayment.route?.fare || 5000}`
                                                        )}`}
                                                        alt={`Barcode Bus ${selectedBusForPayment.plate_number}`}
                                                        className="w-36 h-36 mx-auto"
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = '/images/sample_qris.png';
                                                        }}
                                                    />
                                                );
                                            })()}
                                        </div>
                                        <p className="text-[10px] font-mono text-slate-500">
                                            LALAMPAH-BUS:{selectedBusForPayment.id}:{selectedBusForPayment.plate_number}
                                        </p>
                                    </div>

                                    {/* Halte yang Dilewati Trayek Ini */}
                                    {stops.filter(s => s.transit_route_id === selectedBusForPayment.transit_route_id).length > 0 && (
                                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-left text-[11px] space-y-1">
                                            <span className="font-bold text-slate-700 block text-[10px] uppercase">Halte Singgah Trayek Ini:</span>
                                            <div className="text-slate-600 flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                                                {stops.filter(s => s.transit_route_id === selectedBusForPayment.transit_route_id).map((st, i) => (
                                                    <span key={st.id || i} className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px]">
                                                        {st.name}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Rincian Tarif & Supir */}
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
                                        <div className="flex items-center justify-between text-slate-600">
                                            <span>Pengemudi Bertugas:</span>
                                            <span className="font-bold text-slate-800">
                                                {selectedBusForPayment.driver_name || 'Petugas Armada'}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-slate-600 pt-1.5 border-t border-slate-200">
                                            <span className="font-bold text-slate-800">Tarif Flat Resmi Trayek:</span>
                                            <span className="font-mono font-black text-base text-emerald-600">
                                                Rp {Number(selectedBusForPayment.route?.fare || 5000).toLocaleString('id-ID')}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Pilihan Metode Bayar */}
                                    <div className="space-y-1.5">
                                        <label className="block text-[11px] font-bold text-slate-700 uppercase">
                                            Metode Pembayaran
                                        </label>
                                        <select
                                            value={scanPaymentMethod}
                                            onChange={(e) => setScanPaymentMethod(e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-[#0C4A9E] bg-white"
                                        >
                                            <option value="QRIS Dinamis (Bank bjb)">QRIS Dinamis (Bank bjb / Gopay / OVO / Dana)</option>
                                            <option value="Saldo Lalampah Pay">Saldo Akun Lalampah Pay</option>
                                            <option value="E-Money Tap NFC di HP">Kartu Uang Elektronik (E-Money / TapCash / Flazz)</option>
                                        </select>
                                    </div>

                                    {/* Tombol Bayar Sekarang */}
                                    <button
                                        type="button"
                                        onClick={() => handlePayBusBarcode(selectedBusForPayment)}
                                        className="w-full py-3 rounded-xl bg-[#0C4A9E] hover:bg-[#093570] text-white font-bold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                        <svg className="w-4 h-4 text-blue-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        <span>Bayar Tiket Bus Ini (Rp {Number(selectedBusForPayment.route?.fare || 5000).toLocaleString('id-ID')}) &rarr;</span>
                                    </button>
                                </div>
                            ) : (
                                <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-slate-400">
                                    <p className="text-xs">Pilih armada di sebelah kiri untuk melihat barcode dan membayar.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* TAB: TIKET DIGITAL AKTIF (FR-PNP-005 & FR-PNP-006) */}
            {currentTab === 'tiket_aktif' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <h3 className="font-extrabold text-slate-900 text-sm">
                                    Tiket Digital QRIS Aktif Anda
                                </h3>
                            </div>
                            <p className="text-[10px] text-slate-500">
                                Tunjukkan QR Code ini kepada Petugas Halte saat menaiki bus. Masa aktif berlaku 2 Jam (120 Menit).
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => onTabChange('beli_tiket')}
                            className="px-3.5 py-1.5 rounded-lg bg-[#0C4A9E] hover:bg-[#093570] text-white text-xs font-bold transition-colors shadow-xs"
                        >
                            + Beli Tiket Baru
                        </button>
                    </div>

                    {activeTicket ? (
                        <div className="max-w-sm mx-auto bg-white rounded-2xl border border-slate-200/80 shadow-md overflow-hidden text-center">
                            {/* Card Header with Route Identity */}
                            <div
                                className="p-4 text-white text-left relative overflow-hidden"
                                style={{ backgroundColor: activeTicket.route?.color_hex || '#0C4A9E' }}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="px-2 py-0.5 rounded bg-white/20 text-white font-mono font-bold text-[11px]">
                                        {activeTicket.route?.code || 'TMB-01'}
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-900 font-black text-[10px] uppercase tracking-wider">
                                        ● {activeTicket.status === 'active' ? 'AKTIF' : activeTicket.status === 'in_trip' ? 'DI PERJALANAN' : activeTicket.status.toUpperCase()}
                                    </span>
                                </div>
                                <h3 className="text-base font-black mt-1.5">
                                    {activeTicket.route?.name || 'Koridor 1 (Cibiru - Elang)'}
                                </h3>
                                <p className="text-[11px] text-white/80">
                                    Tarif Flat: <strong>Rp {Number(activeTicket.fare || 5000).toLocaleString('id-ID')}</strong>
                                </p>
                            </div>

                            {/* QR Code Container */}
                            <div className="p-5 space-y-4 bg-slate-50/50">
                                <div className="space-y-0.5">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                        Hitung Mundur Masa Aktif (2 Jam TTL):
                                    </span>
                                    <div className="font-mono font-black text-2xl sm:text-3xl text-[#0C4A9E]">
                                        {formatCountdown(remainingSeconds)}
                                    </div>
                                    <p className="text-[10px] text-slate-500">
                                        {remainingSeconds > 0 ? 'Tiket sah dan dapat dipindai di halte' : 'Tiket telah kedaluwarsa'}
                                    </p>
                                </div>

                                {/* QR Code Simulation */}
                                <div className="w-44 h-44 mx-auto bg-white p-3 rounded-xl border-2 border-slate-900 shadow-xs flex flex-col items-center justify-center space-y-1.5">
                                    <div className="w-10 h-10 rounded-lg bg-[#0C4A9E] text-white flex items-center justify-center font-black text-xl shadow-xs">
                                        L
                                    </div>
                                    <div className="text-[11px] font-mono font-black text-slate-800 tracking-wider">
                                        {activeTicket.ticket_code}
                                    </div>
                                    <p className="text-[8px] text-slate-400 font-semibold uppercase">
                                        [ VERIFIED QRIS DISHUB JABAR ]
                                    </p>
                                </div>

                                <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-slate-700 space-y-1">
                                    <p>Penumpang: <strong>{user?.name}</strong></p>
                                    {activeTicket.bus && (
                                        <p className="text-emerald-800 font-bold">
                                            Armada Bus: <span className="font-mono">{activeTicket.bus.plate_number}</span> ({activeTicket.bus.operator_name || 'Operator'})
                                        </p>
                                    )}
                                    <p className="text-slate-500 text-[10px]">
                                        Metode Bayar: <strong>{activeTicket.payment_method || 'QRIS Dinamis'}</strong>
                                    </p>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center max-w-md mx-auto space-y-3">
                            <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#0C4A9E] flex items-center justify-center mx-auto border border-blue-200">
                                <svg className="w-6 h-6 text-[#0C4A9E]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                                </svg>
                            </div>
                            <h3 className="text-sm font-bold text-slate-900">
                                Anda Belum Memiliki Tiket Aktif
                            </h3>
                            <p className="text-[11px] text-slate-500 leading-normal">
                                Beli tiket perjalanan Anda sekarang. Satu tiket berlaku flat untuk seluruh rute koridor pilihan Anda selama 2 Jam.
                            </p>
                            <button
                                type="button"
                                onClick={() => onTabChange('beli_tiket')}
                                className="px-4 py-2 rounded-lg bg-[#0C4A9E] hover:bg-[#093570] text-white font-bold text-xs transition-colors shadow-xs"
                            >
                                Beli Tiket Perjalanan Sekarang &rarr;
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* TAB: BELI TIKET QRIS (FR-PNP-005) */}
            {currentTab === 'beli_tiket' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs">
                        <h3 className="font-extrabold text-slate-900 text-sm">
                            Pembelian Tiket Digital QRIS Instan
                        </h3>
                        <p className="text-[10px] text-slate-500">
                            Pilih koridor yang akan Anda tumpangi dan bayar langsung dengan QRIS
                        </p>
                    </div>

                    <form onSubmit={handlePurchase} className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                        {/* Pilih Koridor */}
                        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3">
                            <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                                1. Pilih Koridor Rute Perjalanan Anda:
                            </h4>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {routes.map((corridor) => (
                                    <div
                                        key={corridor.id}
                                        onClick={() => setSelectedRouteId(corridor.id)}
                                        className={`p-3 rounded-lg border cursor-pointer transition-all ${
                                            selectedRouteId === corridor.id
                                                ? 'border-[#0C4A9E] bg-blue-50/60 ring-1 ring-[#0C4A9E]'
                                                : 'border-slate-200 hover:border-slate-300 bg-white'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span
                                                className="px-2 py-0.2 rounded text-[10px] font-bold text-white"
                                                style={{ backgroundColor: corridor.color_hex || '#0C4A9E' }}
                                            >
                                                {corridor.code}
                                            </span>
                                            <span className="text-xs font-black text-emerald-700">
                                                Rp {Number(corridor.fare).toLocaleString('id-ID')}
                                            </span>
                                        </div>
                                        <h5 className="font-bold text-xs text-slate-900">{corridor.name}</h5>
                                        <p className="text-[10px] text-slate-500 mt-0.5">
                                            {corridor.origin} &rarr; {corridor.destination}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Ringkasan Bayar */}
                        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between space-y-4">
                            <div className="space-y-3">
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                                    2. Metode Pembayaran:
                                </h4>

                                <div>
                                    <select
                                        value={paymentMethod}
                                        onChange={(e) => setPaymentMethod(e.target.value)}
                                        className="w-full text-xs font-bold rounded-lg border-slate-300 focus:border-[#0C4A9E] focus:ring-[#0C4A9E] p-2"
                                    >
                                        <option value="QRIS Dinamis (Bank bjb)">QRIS Dinamis (Bank bjb)</option>
                                        <option value="GoPay / GoTo Financial">GoPay / GoTo Financial</option>
                                        <option value="OVO E-Wallet">OVO E-Wallet</option>
                                        <option value="DANA Dompet Digital">DANA Dompet Digital</option>
                                        <option value="ShopeePay">ShopeePay</option>
                                    </select>
                                </div>

                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] space-y-1.5">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Tarif Flat</span>
                                        <span className="font-bold">Rp 5.000</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Biaya Layanan</span>
                                        <span className="font-bold text-emerald-600">Rp 0 (Gratis)</span>
                                    </div>
                                    <div className="pt-1.5 border-t border-slate-200 flex justify-between text-xs font-black">
                                        <span>Total Bayar</span>
                                        <span className="text-[#0C4A9E]">Rp 5.000</span>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full py-2.5 rounded-lg bg-[#0C4A9E] hover:bg-[#093570] text-white text-xs font-bold transition-colors shadow-xs"
                            >
                                Bayar Sekarang &amp; Terbitkan Tiket &rarr;
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* TAB: RIWAYAT TIKET (FR-PNP-008) */}
            {currentTab === 'riwayat_tiket' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs">
                        <h3 className="font-extrabold text-slate-900 text-sm">
                            Riwayat Perjalanan &amp; Pembelian Tiket
                        </h3>
                        <p className="text-[10px] text-slate-500">
                            Daftar tiket yang telah Anda gunakan sebelumnya
                        </p>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs text-slate-700">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                                    <tr>
                                        <th className="px-4 py-2.5 font-bold">Kode Tiket</th>
                                        <th className="px-4 py-2.5 font-bold">Koridor Rute</th>
                                        <th className="px-4 py-2.5 font-bold">Tarif</th>
                                        <th className="px-4 py-2.5 font-bold">Metode Bayar</th>
                                        <th className="px-4 py-2.5 font-bold">Status</th>
                                        <th className="px-4 py-2.5 font-bold">Tanggal</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {userTickets.map((ticket) => (
                                        <tr key={ticket.id} className="hover:bg-slate-50">
                                            <td className="px-4 py-2.5 font-mono font-bold text-slate-900">
                                                {ticket.ticket_code}
                                            </td>
                                            <td className="px-4 py-2.5 font-bold">
                                                {ticket.route?.name || 'Trans Metro Bandung'}
                                            </td>
                                            <td className="px-4 py-2.5 font-bold text-emerald-700">
                                                Rp {Number(ticket.fare).toLocaleString('id-ID')}
                                            </td>
                                            <td className="px-4 py-2.5 text-slate-500">
                                                {ticket.payment_method || 'QRIS'}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <span
                                                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                                        ticket.status === 'active'
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : ticket.status === 'used'
                                                            ? 'bg-blue-100 text-blue-800'
                                                            : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {ticket.status.toUpperCase()}
                                                </span>
                                            </td>
                                            <td className="px-4 py-2.5 text-slate-400 font-mono text-[10px]">
                                                {new Date(ticket.created_at).toLocaleDateString('id-ID')}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB: PETA LIVE POSISI BUS */}
            {currentTab === 'peta_transit' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <h3 className="font-extrabold text-slate-900 text-sm">
                                    Peta Pelacakan Posisi Bus Real-Time
                                </h3>
                            </div>
                            <p className="text-[10px] text-slate-500">
                                Pantau lokasi live armada bus di seluruh kota Bandung sebelum menuju ke halte
                            </p>
                        </div>
                        <span className="font-mono text-emerald-800 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 text-xs">
                            {buses.filter(b => b.status === 'active').length} Bus Bergerak Aktif
                        </span>
                    </div>

                    <RealTimeTransitMap
                        routes={routes}
                        buses={buses}
                        stops={stops}
                        onSelectBus={onSelectBus}
                        height="520px"
                    />

                    {/* Quick Bus Finder Cards */}
                    <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3">
                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                            Armada Bus Terdekat di Jalur
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {buses.map((bus) => (
                                <div
                                    key={bus.id}
                                    onClick={() => onSelectBus && onSelectBus(bus)}
                                    className="p-3 rounded-xl border border-slate-200/80 hover:border-[#0C4A9E] bg-slate-50/50 hover:bg-blue-50/30 transition-all cursor-pointer space-y-2"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono font-black text-sm text-slate-900">
                                            {bus.plate_number}
                                        </span>
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                            bus.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                                        }`}>
                                            {bus.status === 'active' ? 'Sedang Jalan' : 'Istirahat'}
                                        </span>
                                    </div>
                                    <div className="text-[11px] text-slate-600 space-y-0.5">
                                        <p className="font-medium text-slate-800 truncate">{bus.route?.name || 'Koridor Bandung'}</p>
                                        <p className="text-[10px] text-slate-400">{bus.operator_name}</p>
                                    </div>
                                    <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px]">
                                        <span className="text-slate-500">Muatan Kursi:</span>
                                        <span className="font-mono font-bold text-slate-800">
                                            {bus.current_passengers || 0} / {bus.capacity || 40} ({Math.round(((bus.current_passengers || 0) / (bus.capacity || 40)) * 100)}%)
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* TAB: KORIDOR & TARIF TRANSIT */}
            {currentTab === 'koridor' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div>
                            <h3 className="font-extrabold text-slate-900 text-sm">
                                Direktori Koridor, Rute & Tarif Resmi
                            </h3>
                            <p className="text-[10px] text-slate-500">
                                Seluruh trayek bus Trans Metro Bandung (TMB), Trans Metro Pasundan (TMP), dan DAMRI
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {routes.map((route) => (
                            <div
                                key={route.id}
                                className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3 flex flex-col justify-between"
                            >
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span
                                                className="px-2.5 py-1 rounded-lg text-white font-mono font-black text-xs shadow-xs"
                                                style={{ backgroundColor: route.color_hex || '#0C4A9E' }}
                                            >
                                                {route.code}
                                            </span>
                                            <div>
                                                <h4 className="font-black text-slate-900 text-xs sm:text-sm">
                                                    {route.name}
                                                </h4>
                                                <p className="text-[10px] text-slate-400">
                                                    {route.service_type || 'Trans Metro Bandung'}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="font-mono font-bold text-emerald-700 text-xs bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                            Rp {Number(route.fare || 5000).toLocaleString('id-ID')}
                                        </span>
                                    </div>

                                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs space-y-1 text-slate-600">
                                        <p><span className="font-semibold text-slate-700">Asal:</span> {route.origin}</p>
                                        <p><span className="font-semibold text-slate-700">Tujuan:</span> {route.destination}</p>
                                        <p><span className="font-semibold text-slate-700">Jam Operasional:</span> {route.operating_hours || '05:30 - 21:00 WIB'}</p>
                                    </div>

                                    {route.stops && route.stops.length > 0 && (
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                                                Titik Halte Dilewati ({route.stops.length} Halte):
                                            </p>
                                            <div className="flex flex-wrap gap-1">
                                                {route.stops.slice(0, 6).map((st, i) => (
                                                    <span
                                                        key={i}
                                                        className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[9px] font-medium text-slate-700"
                                                    >
                                                        {i + 1}. {st.name}
                                                    </span>
                                                ))}
                                                {route.stops.length > 6 && (
                                                    <span className="text-[9px] text-slate-400 self-center">
                                                        +{route.stops.length - 6} halte lainnya
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedRouteId(route.id);
                                        if (onTabChange) onTabChange('beli_tiket');
                                        if (setActiveTab) setActiveTab('beli_tiket');
                                    }}
                                    className="w-full py-2 rounded-lg bg-[#0C4A9E] hover:bg-[#093570] text-white text-xs font-semibold transition-colors shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                                    </svg>
                                    <span>Beli Tiket (Rp {Number(route.fare || 5000).toLocaleString('id-ID')})</span>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* TAB: WARTA & KEBIJAKAN DISHUB */}
            {currentTab === 'cms_berita' && (
                <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs">
                        <h3 className="font-extrabold text-slate-900 text-sm">
                            Warta, Pengumuman & Kebijakan Dishub Bandung
                        </h3>
                        <p className="text-[10px] text-slate-500">
                            Informasi resmi integrasi tarif, perubahan jam operasional, dan info rute transportasi publik
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {news.map((item) => (
                            <div
                                key={item.id}
                                className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between space-y-3 hover:border-[#0C4A9E] transition-colors"
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
                                            {item.category || 'INFORMASI RESMI'}
                                        </span>
                                        <span className="text-[10px] text-slate-400 font-mono">
                                            {item.read_time || '2 Menit'}
                                        </span>
                                    </div>
                                    <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm line-clamp-2">
                                        {item.title}
                                    </h4>
                                    <p className="text-[11px] text-slate-600 line-clamp-3 leading-relaxed">
                                        {item.summary || item.content}
                                    </p>
                                </div>

                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                                    <span>Penerbit: <strong>{item.author || 'Dishub Bandung'}</strong></span>
                                    <span className="text-emerald-600 font-bold">Terverifikasi</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

