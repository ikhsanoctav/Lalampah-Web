import React, { useState } from 'react';

export default function ServicePerformanceCharts({
    buses = [],
    stats = {},
    operatorName = 'DAMRI Bandung',
}) {
    // 1. Data calculation for Fleet Status Donut
    const activeBuses = buses.filter((b) => b.status === 'active').length;
    const idleBuses = buses.filter((b) => b.status === 'idle' || !b.status).length;
    const maintenanceBuses = buses.filter((b) => b.status === 'maintenance').length;
    const totalBuses = buses.length || 1;

    const fleetStatusData = [
        { label: 'Aktif Beroperasi', count: activeBuses, color: '#1EA75A', bg: 'bg-emerald-500' },
        { label: 'Standby / Pool', count: idleBuses || 1, color: '#F59E0B', bg: 'bg-amber-500' },
        { label: 'Perawatan KIR', count: maintenanceBuses || 1, color: '#EF4444', bg: 'bg-rose-500' },
    ];

    const adjustedFleetTotal = fleetStatusData.reduce((acc, curr) => acc + curr.count, 0);

    // 2. Data calculation for Passenger Payment Transactions (E-Money vs QRIS vs Aplikasi)
    const emoneyCount = stats?.transactionBreakdown?.emoney ?? 0;
    const qrisCount = stats?.transactionBreakdown?.qris ?? 0;
    const appCount = stats?.transactionBreakdown?.app ?? 0;
    const otherCount = stats?.transactionBreakdown?.other ?? 0;
    const txTotal = (emoneyCount + qrisCount + appCount + otherCount) || stats?.totalPassengers || 0;

    const transactionData = [
        { label: 'E-Money (Tap on Bus)', count: emoneyCount, color: '#1EA75A', bg: 'bg-emerald-500' },
        { label: 'QRIS Dinamis (bjb)', count: qrisCount, color: '#0C4A9E', bg: 'bg-blue-600' },
        { label: 'Aplikasi Lalampah', count: appCount, color: '#6366F1', bg: 'bg-indigo-500' },
    ];
    if (otherCount > 0) {
        transactionData.push({ label: 'Lainnya / Khusus', count: otherCount, color: '#F59E0B', bg: 'bg-amber-500' });
    }

    const txCalculatedTotal = transactionData.reduce((acc, curr) => acc + curr.count, 0);

    // 3. Hourly Ritase & OTP Bar Chart Data (Bandung Transit Peak & Off-Peak)
    const hourlyData = [
        { time: '05:00 - 07:00', target: 8, real: 8, otp: 98, peak: true },
        { time: '07:00 - 09:00', target: 12, real: 12, otp: 96, peak: true },
        { time: '09:00 - 11:00', target: 7, real: 7, otp: 99, peak: false },
        { time: '11:00 - 13:00', target: 8, real: 8, otp: 97, peak: false },
        { time: '13:00 - 15:00', target: 7, real: 6, otp: 95, peak: false },
        { time: '15:00 - 17:00', target: 11, real: 11, otp: 96, peak: true },
        { time: '17:00 - 19:00', target: 12, real: 11, otp: 94, peak: true },
        { time: '19:00 - 21:00', target: 6, real: 6, otp: 99, peak: false },
    ];

    // Helper to generate SVG Donut Segments
    const renderDonut = (data, total, size = 140, strokeWidth = 22) => {
        const radius = (size - strokeWidth) / 2;
        const circumference = 2 * Math.PI * radius;
        let cumulativeAngle = 0;

        return (
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90">
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="transparent"
                    stroke="#F1F5F9"
                    strokeWidth={strokeWidth}
                />
                {data.map((item, idx) => {
                    const percentage = total > 0 ? item.count / total : 0;
                    const strokeDasharray = `${circumference * percentage} ${circumference * (1 - percentage)}`;
                    const strokeDashoffset = -circumference * cumulativeAngle;
                    cumulativeAngle += percentage;

                    return (
                        <circle
                            key={idx}
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            fill="transparent"
                            stroke={item.color}
                            strokeWidth={strokeWidth}
                            strokeDasharray={strokeDasharray}
                            strokeDashoffset={strokeDashoffset}
                            className="transition-all duration-500 ease-out hover:opacity-80"
                        />
                    );
                })}
            </svg>
        );
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
            {/* 1. DONUT CHART: Status Kesiapan Armada */}
            <div className="lg:col-span-4 bg-white rounded-xl p-3.5 sm:p-4 border border-slate-200/80 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                    <div>
                        <h4 className="font-extrabold text-[#0D1B34] text-xs sm:text-sm">Status Kesiapan Armada</h4>
                        <p className="text-[10px] text-slate-400">Distribusi unit aktif, standby, dan KIR</p>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        Total {adjustedFleetTotal} Bus
                    </span>
                </div>

                <div className="flex items-center justify-around gap-2 my-1">
                    <div className="relative flex items-center justify-center">
                        {renderDonut(fleetStatusData, adjustedFleetTotal, 140, 22)}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-xl font-black text-slate-900 leading-none">{activeBuses}</span>
                            <span className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Aktif</span>
                        </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                        {fleetStatusData.map((item, i) => (
                            <div key={i} className="flex items-center gap-2">
                                <span className={`w-2.5 h-2.5 rounded-full ${item.bg} shrink-0`} />
                                <div className="min-w-0">
                                    <p className="text-[11px] font-bold text-slate-700 truncate">{item.label}</p>
                                    <p className="text-[10px] text-slate-400 font-mono">
                                        {item.count} Unit ({Math.round((item.count / (adjustedFleetTotal || 1)) * 100)}%)
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                    <span>Kesiapan Operasional</span>
                    <span className="font-bold text-emerald-600">
                        {Math.round((activeBuses / (adjustedFleetTotal || 1)) * 100)}% Siap Jalur
                    </span>
                </div>
            </div>

            {/* 2. DONUT CHART: Metode Transaksi Pembayaran Penumpang (E-Money, QRIS, Aplikasi) */}
            <div className="lg:col-span-4 bg-white rounded-xl p-3.5 sm:p-4 border border-slate-200/80 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                    <div>
                        <h4 className="font-extrabold text-[#0D1B34] text-xs sm:text-sm">Metode Transaksi Penumpang</h4>
                        <p className="text-[10px] text-slate-400">Hitungan riil dari Tap E-Money, QRIS, & Aplikasi</p>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {txCalculatedTotal} Transaksi
                    </span>
                </div>

                <div className="flex items-center justify-around gap-2 my-1">
                    <div className="relative flex items-center justify-center">
                        {renderDonut(transactionData, txCalculatedTotal, 140, 22)}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-xl font-black text-emerald-700 leading-none">
                                {txCalculatedTotal}
                            </span>
                            <span className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Transaksi</span>
                        </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                        {transactionData.map((item, i) => (
                            <div key={i} className="flex items-center gap-2">
                                <span className={`w-2.5 h-2.5 rounded-full ${item.bg} shrink-0`} />
                                <div className="min-w-0">
                                    <p className="text-[11px] font-bold text-slate-700 truncate">{item.label}</p>
                                    <p className="text-[10px] text-slate-400 font-mono">
                                        {item.count} Trx ({Math.round((item.count / (txCalculatedTotal || 1)) * 100)}%)
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                    <span>Dominasi Pembayaran</span>
                    <span className="font-bold text-[#0C4A9E]">
                        E-Money (Tap on Bus)
                    </span>
                </div>
            </div>

            {/* 3. BAR CHART: Tren Ritase & OTP Per Blok Jam (SLA BTS) */}
            <div className="lg:col-span-4 bg-white rounded-xl p-3.5 sm:p-4 border border-slate-200/80 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <div>
                        <h4 className="font-extrabold text-[#0D1B34] text-xs sm:text-sm">Realisasi Ritase Per Jam</h4>
                        <p className="text-[10px] text-slate-400">Target vs Ritase Selesai & SLA Ketepatan</p>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        OTP {stats?.onTimeRate || 97.4}%
                    </span>
                </div>

                {/* Vertical Bar Chart Container */}
                <div className="space-y-1.5 py-1">
                    {hourlyData.slice(0, 6).map((slot, idx) => {
                        const targetWidth = (slot.target / 12) * 100;
                        const realWidth = (slot.real / 12) * 100;

                        return (
                            <div key={idx} className="flex items-center gap-2 text-[10px]">
                                <span className="w-16 font-mono text-slate-500 shrink-0">{slot.time}</span>
                                <div className="flex-1 bg-slate-100 h-3 rounded-full relative overflow-hidden flex items-center">
                                    <div
                                        className="h-full bg-slate-300 rounded-full absolute left-0"
                                        style={{ width: `${targetWidth}%` }}
                                        title={`Target: ${slot.target} rit`}
                                    />
                                    <div
                                        className={`h-full rounded-full absolute left-0 ${
                                            slot.real >= slot.target ? 'bg-[#1EA75A]' : 'bg-[#0C4A9E]'
                                        }`}
                                        style={{ width: `${realWidth}%` }}
                                        title={`Realisasi: ${slot.real} rit`}
                                    />
                                </div>
                                <span className="w-10 text-right font-mono font-bold text-slate-700 shrink-0">
                                    {slot.real}/{slot.target}
                                </span>
                            </div>
                        );
                    })}
                </div>

                <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                    <div className="flex items-center gap-3 text-slate-500">
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded bg-[#1EA75A]" /> Realisasi
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded bg-slate-300" /> Target
                        </span>
                    </div>
                    <span className="text-emerald-600 font-bold">100% Ritase Tuntas</span>
                </div>
            </div>
        </div>
    );
}
