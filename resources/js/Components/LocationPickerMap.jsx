import React, { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

export default function LocationPickerMap({
    latitude = -6.9175,
    longitude = 107.6191,
    onChange,
    height = '240px',
}) {
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const markerRef = useRef(null);

    const lat = typeof latitude === 'number' && !isNaN(latitude) ? latitude : -6.9175;
    const lng = typeof longitude === 'number' && !isNaN(longitude) ? longitude : 107.6191;

    // 1. Initialize Map on Mount
    useEffect(() => {
        if (!mapContainerRef.current) return;
        if (mapInstanceRef.current) return;

        // Custom Halte Pin Icon
        const halteIcon = L.divIcon({
            className: 'custom-picker-pin',
            html: `
                <div style="
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 38px;
                    height: 38px;
                    background: #1EA75A;
                    color: white;
                    border-radius: 50%;
                    border: 3px solid white;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                    font-size: 18px;
                    cursor: grab;
                ">
                    🚏
                </div>
            `,
            iconSize: [38, 38],
            iconAnchor: [19, 19],
        });

        const map = L.map(mapContainerRef.current, {
            center: [lat, lng],
            zoom: 15,
            attributionControl: false,
        });

        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
        }).addTo(map);

        // Marker (Draggable)
        const marker = L.marker([lat, lng], {
            icon: halteIcon,
            draggable: true,
        }).addTo(map);

        marker.on('dragend', (e) => {
            const position = e.target.getLatLng();
            if (onChange) {
                onChange(parseFloat(position.lat.toFixed(6)), parseFloat(position.lng.toFixed(6)));
            }
        });

        // Click on map to move marker
        map.on('click', (e) => {
            const { lat: clickLat, lng: clickLng } = e.latlng;
            marker.setLatLng([clickLat, clickLng]);
            if (onChange) {
                onChange(parseFloat(clickLat.toFixed(6)), parseFloat(clickLng.toFixed(6)));
            }
        });

        mapInstanceRef.current = map;
        markerRef.current = marker;

        // Delay invalidateSize to ensure modal render has stabilized
        const timer = setTimeout(() => {
            map.invalidateSize();
        }, 250);

        return () => {
            clearTimeout(timer);
            map.remove();
            mapInstanceRef.current = null;
            markerRef.current = null;
        };
    }, []);

    // 2. Sync marker when latitude/longitude props change externally
    useEffect(() => {
        if (!markerRef.current || !mapInstanceRef.current) return;
        const currentPos = markerRef.current.getLatLng();
        if (Math.abs(currentPos.lat - lat) > 0.0001 || Math.abs(currentPos.lng - lng) > 0.0001) {
            markerRef.current.setLatLng([lat, lng]);
            mapInstanceRef.current.panTo([lat, lng]);
        }
    }, [lat, lng]);

    const landmarks = [
        { name: 'Alun-Alun Bandung', lat: -6.9218, lng: 107.6074 },
        { name: 'Gedung Sate', lat: -6.9025, lng: 107.6186 },
        { name: 'Simpang Dago', lat: -6.8850, lng: 107.6136 },
        { name: 'Leuwipanjang', lat: -6.9472, lng: 107.5936 },
        { name: 'Cicaheum', lat: -6.9022, lng: 107.6575 },
    ];

    const handleFlyTo = (targetLat, targetLng) => {
        if (mapInstanceRef.current && markerRef.current) {
            markerRef.current.setLatLng([targetLat, targetLng]);
            mapInstanceRef.current.setView([targetLat, targetLng], 16);
            if (onChange) {
                onChange(targetLat, targetLng);
            }
        }
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>Peta Penentuan Titik Koordinat:</span>
                </span>
                <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    Klik atau geser pin
                </span>
            </div>

            {/* Quick Landmark Jump Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold text-slate-400">Pintasan:</span>
                {landmarks.map((lm, idx) => (
                    <button
                        key={idx}
                        type="button"
                        onClick={() => handleFlyTo(lm.lat, lm.lng)}
                        className="px-2 py-0.5 rounded-md bg-white hover:bg-slate-50 hover:border-[#0C4A9E] border border-slate-200 text-[11px] font-medium text-slate-700 transition-colors shadow-2xs"
                    >
                        {lm.name}
                    </button>
                ))}
            </div>

            <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 shadow-2xs isolate">
                <div ref={mapContainerRef} style={{ height, width: '100%', zIndex: 10 }} />

                {/* Floating Coordinate Pill */}
                <div className="absolute bottom-2 left-2 right-2 z-20 bg-white/95 backdrop-blur-xs rounded-lg border border-slate-200 shadow-2xs px-3 py-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>Koordinat Terpilih:</span>
                    </span>
                    <span className="font-mono font-semibold text-slate-900 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                        {lat.toFixed(6)}, {lng.toFixed(6)}
                    </span>
                </div>
            </div>
            <p className="text-[11px] text-slate-500">
                Klik pada peta atau geser penanda untuk menentukan posisi koordinat halte.
            </p>
        </div>
    );
}

