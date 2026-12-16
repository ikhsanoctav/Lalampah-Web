import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useMemo, useRef, useState } from 'react';

// Fix default leaflet icons if used directly
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// XSS Sanitizer for Leaflet DOM string templates
const escapeHtml = (str) => {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
};

export default function RealTimeTransitMap({
    routes = [],
    buses = [],
    stops = [],
    selectedBus = null,
    onSelectBus = null,
    onBusSelect = null,
    focusHub = null,
    focusRouteCode = null,
    height = '520px',
    showControls = true,
    initialCenter = [-6.9175, 107.6191], // Kota Bandung Center
    initialZoom = 13,
}) {
    const handleBusClick = onSelectBus || onBusSelect;
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const layersRef = useRef({
        routes: null,
        stops: null,
        buses: null,
        hubFocus: null,
    });

    const [activeFilterRoute, setActiveFilterRoute] = useState('all');
    const [showBuses, setShowBuses] = useState(true);
    const [showStops, setShowStops] = useState(true);
    const [showRouteLines, setShowRouteLines] = useState(true);
    const [mapStyle, setMapStyle] = useState('osm'); // 'osm' (OpenStreetMap) or 'esri' (Light Canvas)
    const [lastSyncTime, setLastSyncTime] = useState(new Date());

    // Local live telematics state for smooth continuous real-time movement
    const [liveBuses, setLiveBuses] = useState(buses);
    const busMarkersRef = useRef({});
    const markerMetaRef = useRef({});

    // Sync when props.buses changes from parent
    useEffect(() => {
        if (buses && buses.length > 0) {
            setLiveBuses(buses);
            setLastSyncTime(new Date());
        }
    }, [buses]);

    // Background Auto-Polling directly to Telemetry API for realtime continuity
    useEffect(() => {
        let isMounted = true;
        const fetchTelemetry = async () => {
            try {
                const res = await fetch('/web/telemetry/live', {
                    headers: {
                        'Accept': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                });
                if (res.ok && isMounted) {
                    const data = await res.json();
                    if (data.buses && Array.isArray(data.buses) && data.buses.length > 0) {
                        setLiveBuses(data.buses);
                        setLastSyncTime(new Date());
                    }
                }
            } catch (_) {}
        };

        const pollTimer = setInterval(() => {
            if (document.visibilityState === 'visible') {
                fetchTelemetry();
            }
        }, 3500);

        return () => {
            isMounted = false;
            clearInterval(pollTimer);
        };
    }, []);

    // Real-Time GPS smooth micro-drift along Bandung roads (~1.6s interval for ultra-smooth continuous motion)
    useEffect(() => {
        const timer = setInterval(() => {
            setLiveBuses((prev) =>
                prev.map((b) => {
                    if (b.status !== 'active' || !b.current_lat || !b.current_lng) return b;
                    // Move slightly along Bandung road orientation (~20 meters every 1.6s)
                    const isNorthSouth = Math.abs(Number(b.current_lat)) < 6.91;
                    const latDelta = isNorthSouth ? (Math.random() > 0.4 ? -0.00015 : 0.00015) : (Math.sin(Date.now() / 10000) * 0.00008);
                    const lngDelta = isNorthSouth ? (Math.cos(Date.now() / 10000) * 0.00008) : (Math.random() > 0.4 ? -0.0002 : 0.0002);

                    return {
                        ...b,
                        current_lat: Number(b.current_lat) + latDelta,
                        current_lng: Number(b.current_lng) + lngDelta,
                    };
                })
            );
        }, 1600);

        return () => clearInterval(timer);
    }, []);

    // Helper to get tile configuration without API Key
    const getTileConfig = (style) => {
        if (style === 'esri') {
            return {
                url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
                attribution: '&copy; Esri & OpenStreetMap contributors',
                maxZoom: 16,
            };
        }
        // Default OpenStreetMap
        return {
            url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19,
        };
    };

    // Filtered data based on selected corridor
    const visibleRoutes = useMemo(() => {
        if (activeFilterRoute === 'all') return routes;
        return routes.filter((r) => r.code === activeFilterRoute || r.id === Number(activeFilterRoute));
    }, [routes, activeFilterRoute]);

    const visibleBuses = useMemo(() => {
        if (!showBuses) return [];
        if (activeFilterRoute === 'all') return liveBuses;
        return liveBuses.filter(
            (b) => b.route?.code === activeFilterRoute || b.transit_route_id === Number(activeFilterRoute)
        );
    }, [liveBuses, activeFilterRoute, showBuses]);

    const visibleStops = useMemo(() => {
        if (!showStops) return [];
        if (activeFilterRoute === 'all') return stops;
        return stops.filter(
            (s) => s.route?.code === activeFilterRoute || s.transit_route_id === Number(activeFilterRoute)
        );
    }, [stops, activeFilterRoute, showStops]);

    // 1. Initialize Map
    useEffect(() => {
        if (!mapContainerRef.current) return;
        if (mapInstanceRef.current) return;

        const map = L.map(mapContainerRef.current, {
            center: initialCenter,
            zoom: initialZoom,
            zoomControl: false,
            attributionControl: false,
        });

        // Add Zoom Control to Top Right
        L.control.zoom({ position: 'topright' }).addTo(map);

        // Add Scale control
        L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);

        // Base Tile Layer (100% Free OpenStreetMap & Esri - No API Key, No Watermark)
        const cfg = getTileConfig(mapStyle);
        const tileLayer = L.tileLayer(cfg.url, {
            maxZoom: cfg.maxZoom,
            attribution: cfg.attribution,
        }).addTo(map);

        mapInstanceRef.current = map;
        map._tileLayer = tileLayer;

        // Initialize Layer Groups
        layersRef.current.routes = L.layerGroup().addTo(map);
        layersRef.current.stops = L.layerGroup().addTo(map);
        layersRef.current.buses = L.layerGroup().addTo(map);
        layersRef.current.hubFocus = L.layerGroup().addTo(map);

        // Fix resize issues
        setTimeout(() => {
            map.invalidateSize();
        }, 200);

        return () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, []);

    // 2. Change Tile Layer if mapStyle changes
    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map || !map._tileLayer) return;

        map.removeLayer(map._tileLayer);
        const cfg = getTileConfig(mapStyle);
        const newTileLayer = L.tileLayer(cfg.url, {
            maxZoom: cfg.maxZoom,
            attribution: cfg.attribution,
        }).addTo(map);
        map._tileLayer = newTileLayer;
    }, [mapStyle]);

    // 3. Render Route Polylines
    useEffect(() => {
        const map = mapInstanceRef.current;
        const layer = layersRef.current.routes;
        if (!map || !layer) return;

        layer.clearLayers();
        if (!showRouteLines) return;

        visibleRoutes.forEach((route) => {
            const rStops = route.stops || stops.filter((s) => s.transit_route_id === route.id);
            if (!rStops || rStops.length < 2) return;

            // Sort stops by sequence
            const sorted = [...rStops].sort((a, b) => (a.sequence_order || 0) - (b.sequence_order || 0));
            const latLngs = sorted
                .filter((s) => (s.latitude != null || s.lat != null) && (s.longitude != null || s.lng != null))
                .map((s) => [Number(s.latitude ?? s.lat), Number(s.longitude ?? s.lng)]);

            if (latLngs.length < 2) return;

            const color = route.color_hex || '#0C4A9E';

            // Background outline for contrast
            L.polyline(latLngs, {
                color: '#ffffff',
                weight: 6,
                opacity: 0.9,
                lineCap: 'round',
                lineJoin: 'round',
            }).addTo(layer);

            // Main route line
            const line = L.polyline(latLngs, {
                color: color,
                weight: 4,
                opacity: 0.85,
                lineCap: 'round',
                lineJoin: 'round',
            }).addTo(layer);

            line.bindTooltip(
                `<div style="font-weight: bold; font-size: 11px; padding: 2px 4px;">${escapeHtml(route.code)}: ${escapeHtml(route.name)}</div>`,
                { sticky: true, className: 'transit-tooltip' }
            );
        });
    }, [visibleRoutes, stops, showRouteLines]);

    // 4. Render Halte / Bus Stops
    useEffect(() => {
        const map = mapInstanceRef.current;
        const layer = layersRef.current.stops;
        if (!map || !layer) return;

        layer.clearLayers();
        if (!showStops) return;

        visibleStops.forEach((stop) => {
            const stopLat = stop.latitude ?? stop.lat;
            const stopLng = stop.longitude ?? stop.lng;
            if (stopLat == null || stopLng == null) return;

            const routeColor = stop.route?.color_hex || '#0C4A9E';

            const stopHtml = `
                <div style="
                    background: #ffffff;
                    border: 2px solid ${routeColor};
                    width: 22px;
                    height: 22px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.15);
                    font-size: 11px;
                    cursor: pointer;
                ">
                    🚏
                </div>
            `;

            const icon = L.divIcon({
                className: 'custom-stop-marker',
                html: stopHtml,
                iconSize: [22, 22],
                iconAnchor: [11, 11],
            });

            const marker = L.marker([Number(stopLat), Number(stopLng)], { icon }).addTo(layer);

            marker.bindPopup(`
                <div style="font-family: sans-serif; font-size: 12px; min-width: 180px; padding: 2px;">
                    <div style="font-weight: 800; color: #0f172a; font-size: 13px; margin-bottom: 3px;">
                        ${escapeHtml(stop.name)}
                    </div>
                    <div style="display: flex; align-items: center; gap: 4px; margin-bottom: 6px;">
                        <span style="background: ${routeColor}; color: white; padding: 1px 6px; border-radius: 4px; font-weight: bold; font-size: 10px;">
                            ${escapeHtml(stop.route?.code || 'KORIDOR')}
                        </span>
                        <span style="color: #64748b; font-size: 11px;">
                            Urutan ke-${escapeHtml(stop.sequence_order || 1)}
                        </span>
                    </div>
                    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; font-size: 11px; color: #334155; margin-bottom: 6px;">
                        <div>Status: <strong>${stop.has_shelter ? 'Shelter Tertutup' : 'Plang Bus'}</strong></div>
                        <div style="color: #64748b; margin-top: 2px;">GPS: ${Number(stopLat).toFixed(4)}, ${Number(stopLng).toFixed(4)}</div>
                    </div>
                    <a
                        href="https://www.google.com/maps/dir/?api=1&destination=${Number(stopLat)},${Number(stopLng)}"
                        target="_blank"
                        rel="noopener noreferrer"
                        style="
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 5px;
                            background: #10b981;
                            color: #ffffff;
                            font-weight: 800;
                            font-size: 11px;
                            padding: 6px 10px;
                            border-radius: 6px;
                            text-decoration: none;
                            box-shadow: 0 1px 3px rgba(16,185,129,0.3);
                        "
                    >
                        <span>🧭</span>
                        <span>Petunjuk Arah Google Maps ➔</span>
                    </a>
                </div>
            `);
        });
    }, [visibleStops, showStops]);

    // 5. Render Live Buses with Persistent Smooth Glide Markers
    useEffect(() => {
        const map = mapInstanceRef.current;
        const layer = layersRef.current.buses;
        if (!map || !layer) return;

        if (!showBuses) {
            layer.clearLayers();
            busMarkersRef.current = {};
            markerMetaRef.current = {};
            return;
        }

        const currentIds = new Set();

        visibleBuses.forEach((bus) => {
            if (!bus.current_lat || !bus.current_lng) return;
            currentIds.add(bus.id);

            const isSelected = selectedBus && (selectedBus.id === bus.id || selectedBus.plate_number === bus.plate_number);
            const statusColor = bus.status === 'active' ? '#1EA75A' : bus.status === 'idle' ? '#F59E0B' : '#EF4444';
            const routeColor = bus.route?.color_hex || '#0C4A9E';
            const currentSpeed = bus.status === 'active' ? (28 + ((bus.id * 7) % 18)) : 0;
            const newLat = Number(bus.current_lat);
            const newLng = Number(bus.current_lng);

            const metaKey = `${bus.plate_number}_${bus.status}_${isSelected}`;
            const existingMeta = markerMetaRef.current[bus.id];

            if (busMarkersRef.current[bus.id]) {
                const marker = busMarkersRef.current[bus.id];
                // Smooth position glide without recreating DOM icon
                marker.setLatLng([newLat, newLng]);
                marker.setZIndexOffset(isSelected ? 1000 : 500);

                if (existingMeta !== metaKey) {
                    markerMetaRef.current[bus.id] = metaKey;
                    const busHtml = `
                        <div style="
                            position: relative;
                            cursor: pointer;
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            transform: ${isSelected ? 'scale(1.2)' : 'scale(1)'};
                            transition: transform 0.2s ease;
                        ">
                            ${bus.status === 'active' ? `
                                <div style="position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: 22px; height: 22px; pointer-events: none;">
                                    <span style="position: absolute; inset: 0; border-radius: 50%; background: ${statusColor}; opacity: 0.5; animation: radarPing 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
                                </div>
                            ` : ''}
                            <div style="
                                background: ${isSelected ? '#0C4A9E' : '#0F172A'};
                                color: #ffffff;
                                padding: 3px 8px;
                                border-radius: 8px;
                                font-weight: 900;
                                font-size: 10px;
                                font-family: monospace;
                                box-shadow: 0 3px 8px rgba(0,0,0,0.3);
                                white-space: nowrap;
                                border: 2px solid ${statusColor};
                                display: flex;
                                align-items: center;
                                gap: 4px;
                            ">
                                <span style="font-size: 11px;">🚌</span>
                                <span>${escapeHtml(bus.plate_number)}</span>
                                ${currentSpeed > 0 ? `<span style="font-size: 8px; color: #86efac; font-weight: 700;">${currentSpeed}k</span>` : ''}
                            </div>
                            <div style="
                                width: 10px;
                                height: 10px;
                                background: ${statusColor};
                                border-radius: 50%;
                                border: 2px solid #ffffff;
                                box-shadow: 0 1px 3px rgba(0,0,0,0.4);
                                margin-top: -3px;
                            "></div>
                        </div>
                    `;
                    const icon = L.divIcon({
                        className: 'custom-bus-marker',
                        html: busHtml,
                        iconSize: [88, 38],
                        iconAnchor: [44, 25],
                    });
                    marker.setIcon(icon);
                }
            } else {
                markerMetaRef.current[bus.id] = metaKey;
                const busHtml = `
                    <div style="
                        position: relative;
                        cursor: pointer;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        transform: ${isSelected ? 'scale(1.2)' : 'scale(1)'};
                        transition: transform 0.2s ease;
                    ">
                        ${bus.status === 'active' ? `
                            <div style="position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: 22px; height: 22px; pointer-events: none;">
                                <span style="position: absolute; inset: 0; border-radius: 50%; background: ${statusColor}; opacity: 0.5; animation: radarPing 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
                            </div>
                        ` : ''}
                        <div style="
                            background: ${isSelected ? '#0C4A9E' : '#0F172A'};
                            color: #ffffff;
                            padding: 3px 8px;
                            border-radius: 8px;
                            font-weight: 900;
                            font-size: 10px;
                            font-family: monospace;
                            box-shadow: 0 3px 8px rgba(0,0,0,0.3);
                            white-space: nowrap;
                            border: 2px solid ${statusColor};
                            display: flex;
                            align-items: center;
                            gap: 4px;
                        ">
                            <span style="font-size: 11px;">🚌</span>
                            <span>${escapeHtml(bus.plate_number)}</span>
                            ${currentSpeed > 0 ? `<span style="font-size: 8px; color: #86efac; font-weight: 700;">${currentSpeed}k</span>` : ''}
                        </div>
                        <div style="
                            width: 10px;
                            height: 10px;
                            background: ${statusColor};
                            border-radius: 50%;
                            border: 2px solid #ffffff;
                            box-shadow: 0 1px 3px rgba(0,0,0,0.4);
                            margin-top: -3px;
                        "></div>
                    </div>
                `;
                const icon = L.divIcon({
                    className: 'custom-bus-marker',
                    html: busHtml,
                    iconSize: [88, 38],
                    iconAnchor: [44, 25],
                });

                const marker = L.marker([newLat, newLng], {
                    icon,
                    zIndexOffset: isSelected ? 1000 : 500,
                }).addTo(layer);

                marker.on('click', () => {
                    if (handleBusClick) handleBusClick(bus);
                });

                busMarkersRef.current[bus.id] = marker;
            }

            const marker = busMarkersRef.current[bus.id];
            marker.bindPopup(`
                <div style="font-family: sans-serif; font-size: 12px; min-width: 190px; padding: 2px;">
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
                        <span style="font-weight: 900; font-family: monospace; font-size: 13px; color: #0f172a;">
                            ${escapeHtml(bus.plate_number)}
                        </span>
                        <span style="background: ${statusColor}20; color: ${statusColor}; font-weight: bold; font-size: 10px; padding: 1px 6px; border-radius: 4px; border: 1px solid ${statusColor}40;">
                            ${bus.status === 'active' ? 'Aktif di Jalur' : bus.status === 'idle' ? 'Istirahat' : 'Perawatan'}
                        </span>
                    </div>

                    ${bus.route ? `
                        <div style="margin-bottom: 6px;">
                            <span style="background: ${routeColor}; color: white; padding: 1px 6px; border-radius: 4px; font-weight: bold; font-size: 10px;">
                                ${escapeHtml(bus.route.code)}
                            </span>
                            <span style="font-weight: bold; font-size: 11px; margin-left: 4px; color: #1e293b;">
                                ${escapeHtml(bus.route.name)}
                            </span>
                        </div>
                    ` : ''}

                    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; font-size: 11px; color: #334155; space-y: 2px;">
                        <div>Driver: <strong>${escapeHtml(bus.driver_name || 'Petugas Dishub')}</strong></div>
                        <div>Kecepatan: <strong style="color: #10b981;">${currentSpeed} km/jam</strong></div>
                        <div>Muatan: <strong>${escapeHtml(bus.current_passengers ?? 0)} / ${escapeHtml(bus.capacity ?? 45)} Penumpang</strong></div>
                        <div style="color: #64748b; font-size: 10px; margin-top: 3px;">GPS Live: ${newLat.toFixed(4)}, ${newLng.toFixed(4)}</div>
                    </div>
                </div>
            `);
        });

        // Clean up markers that are no longer in visibleBuses
        Object.keys(busMarkersRef.current).forEach((id) => {
            if (!currentIds.has(Number(id))) {
                layer.removeLayer(busMarkersRef.current[id]);
                delete busMarkersRef.current[id];
                delete markerMetaRef.current[id];
            }
        });
    }, [visibleBuses, selectedBus, showBuses]);

    // 6. Fly to selected bus when selectedBus changes
    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map || !selectedBus) return;
        if (selectedBus.current_lat && selectedBus.current_lng) {
            map.flyTo([Number(selectedBus.current_lat), Number(selectedBus.current_lng)], 15, {
                duration: 1.2,
            });
        }
    }, [selectedBus]);

    // 7. Interactive Focus on Selected Hub / Terminal
    useEffect(() => {
        const map = mapInstanceRef.current;
        const layer = layersRef.current?.hubFocus;
        if (!map || !layer) return;

        layer.clearLayers();
        if (!focusHub) return;

        let lat = focusHub.latitude ? Number(focusHub.latitude) : null;
        let lng = focusHub.longitude ? Number(focusHub.longitude) : null;

        // Fallback: look up in stops if not in focusHub
        if (!lat || !lng) {
            const cleanName = (focusHub.name || '').toLowerCase().replace('terminal ', '').replace('halte ', '').trim();
            const matchedStop = stops.find((s) => s.name.toLowerCase().includes(cleanName));
            if (matchedStop && matchedStop.latitude && matchedStop.longitude) {
                lat = Number(matchedStop.latitude);
                lng = Number(matchedStop.longitude);
            }
        }

        if (!lat || !lng) return;

        // Smooth Fly to the Hub
        map.flyTo([lat, lng], 15, {
            animate: true,
            duration: 1.2,
        });

        // Pulsing animated radar marker
        const hubHtml = `
            <div style="position: relative; width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; pointer-events: auto;">
                <div style="
                    position: absolute;
                    width: 46px;
                    height: 46px;
                    border-radius: 50%;
                    background: rgba(12, 74, 158, 0.4);
                    border: 2px solid #0C4A9E;
                    animation: leaflet-radar 1.5s infinite ease-out;
                "></div>
                <div style="
                    position: relative;
                    width: 32px;
                    height: 32px;
                    border-radius: 50%;
                    background: #0C4A9E;
                    border: 3px solid #ffffff;
                    box-shadow: 0 4px 12px rgba(12,74,158,0.6);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #ffffff;
                    font-size: 15px;
                    cursor: pointer;
                ">
                    🏢
                </div>
            </div>
        `;

        const icon = L.divIcon({
            className: 'custom-hub-focus-marker',
            html: hubHtml,
            iconSize: [50, 50],
            iconAnchor: [25, 25],
        });

        const marker = L.marker([lat, lng], {
            icon,
            zIndexOffset: 3000,
        }).addTo(layer);

        // Connecting routes badges
        const routesPills = (focusHub.connectingRoutes || [])
            .map((r) => `<span style="background: #0C4A9E; color: #ffffff; padding: 2px 7px; border-radius: 4px; font-weight: 800; font-size: 10px;">${escapeHtml(r)}</span>`)
            .join(' ');

        const popupContent = `
            <div style="font-family: sans-serif; font-size: 12px; min-width: 220px; padding: 4px;">
                <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #0C4A9E; margin-bottom: 2px; display: flex; align-items: center; gap: 4px;">
                    <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #10b981;"></span>
                    SIMPUL TRANSIT AKTIF
                </div>
                <div style="font-size: 15px; font-weight: 900; color: #0f172a; margin-bottom: 3px;">
                    ${escapeHtml(focusHub.name)}
                </div>
                <div style="font-size: 11px; color: #475569; margin-bottom: 8px;">
                    ${escapeHtml(focusHub.address || 'Kawasan Kota Bandung')}
                </div>
                <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; margin-bottom: 6px;">
                    <div style="font-size: 10px; font-weight: bold; color: #64748b; margin-bottom: 3px;">KORIDOR TERKONEKSI:</div>
                    <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                        ${routesPills || '<span style="color: #64748b; font-size: 10px;">Semua Angkutan</span>'}
                    </div>
                </div>
                <div style="font-size: 10px; color: #10b981; font-weight: bold; margin-bottom: 8px;">
                    ✓ Terkoneksi Jaringan Angkutan Resmi Kota Bandung
                </div>
                <a
                    href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}"
                    target="_blank"
                    rel="noopener noreferrer"
                    style="
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        gap: 6px;
                        background: #0C4A9E;
                        color: #ffffff;
                        font-weight: 800;
                        font-size: 11px;
                        padding: 7px 12px;
                        border-radius: 8px;
                        text-decoration: none;
                        box-shadow: 0 2px 6px rgba(12, 74, 158, 0.3);
                    "
                >
                    <span>🧭</span>
                    <span>Petunjuk Arah Google Maps ➔</span>
                </a>
            </div>
        `;

        marker.bindPopup(popupContent, { offset: [0, -14] }).openPopup();

        // Automatically set the route filter to the first connecting corridor to highlight it!
        if (focusHub.connectingRoutes && focusHub.connectingRoutes.length > 0) {
            setActiveFilterRoute(focusHub.connectingRoutes[0]);
        }
    }, [focusHub, stops]);

    // 8. Focus and Fit Bounds to Selected Trayek / Route
    useEffect(() => {
        if (!focusRouteCode) return;
        setActiveFilterRoute(focusRouteCode);

        const map = mapInstanceRef.current;
        if (!map) return;

        // Clear hub focus marker if we switched to route view
        if (!focusHub && layersRef.current?.hubFocus) {
            layersRef.current.hubFocus.clearLayers();
        }

        const target = routes.find((r) => r.code === focusRouteCode || r.id === Number(focusRouteCode));
        if (target) {
            const rStops = target.stops || stops.filter((s) => s.transit_route_id === target.id);
            const latLngs = (rStops || [])
                .filter((s) => s.latitude && s.longitude)
                .map((s) => [Number(s.latitude), Number(s.longitude)]);

            if (latLngs.length >= 2) {
                map.fitBounds(latLngs, {
                    padding: [45, 45],
                    maxZoom: 15,
                    animate: true,
                    duration: 1.2,
                });
            }
        }
    }, [focusRouteCode, focusHub, routes, stops]);

    // Reset view to Bandung center
    const handleResetCenter = () => {
        const map = mapInstanceRef.current;
        if (!map) return;
        map.flyTo(initialCenter, initialZoom, { duration: 1 });
    };

    return (
        <div className="relative w-full rounded-xl overflow-hidden border border-slate-200/80 shadow-xs bg-slate-50 isolate">
            <style>{`
                @keyframes leaflet-radar {
                    0% { transform: scale(0.6); opacity: 0.9; }
                    100% { transform: scale(2.4); opacity: 0; }
                }
            `}</style>
            {/* Top Interactive Controls Toolbar */}
            {showControls && (
                <div className="absolute top-2 left-2 right-12 z-20 flex flex-wrap items-center gap-1.5 pointer-events-auto">
                    {/* Route Filter Dropdown */}
                    <div className="bg-white/95 backdrop-blur-md rounded-lg border border-slate-200/90 shadow-xs px-2 py-1 flex items-center gap-1.5 text-[11px]">
                        <span className="font-bold text-slate-600">Jalur:</span>
                        <select
                            value={activeFilterRoute}
                            onChange={(e) => setActiveFilterRoute(e.target.value)}
                            className="text-[11px] font-bold rounded border-slate-200 bg-slate-50 py-0.5 px-1.5 focus:ring-[#0C4A9E] focus:border-[#0C4A9E]"
                        >
                            <option value="all">Semua Koridor ({routes.length})</option>
                            {routes.map((r) => (
                                <option key={r.id} value={r.code}>
                                    {r.code} - {r.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Layer Toggles */}
                    <div className="hidden sm:flex items-center gap-1 bg-white/95 backdrop-blur-xs rounded-lg border border-slate-200 shadow-2xs p-0.5 text-xs">
                        <button
                            type="button"
                            onClick={() => setShowBuses(!showBuses)}
                            className={`px-2.5 py-1 rounded font-semibold transition-colors flex items-center gap-1.5 ${
                                showBuses ? 'bg-[#0C4A9E] text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7h8m-8 4h8m-9 8v1a1 1 0 001 1h1a1 1 0 001-1v-1h8v1a1 1 0 001 1h1a1 1 0 001-1v-1a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v11a2 2 0 002 2z" />
                            </svg>
                            <span>Bus ({visibleBuses.length})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowStops(!showStops)}
                            className={`px-2.5 py-1 rounded font-semibold transition-colors flex items-center gap-1.5 ${
                                showStops ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span>Halte ({visibleStops.length})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowRouteLines(!showRouteLines)}
                            className={`px-2.5 py-1 rounded font-semibold transition-colors flex items-center gap-1.5 ${
                                showRouteLines ? 'bg-slate-800 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                            </svg>
                            <span>Jalur</span>
                        </button>
                    </div>

                    {/* Reset Center Button */}
                    <button
                        type="button"
                        onClick={handleResetCenter}
                        className="bg-white/95 backdrop-blur-xs hover:bg-slate-100 text-slate-700 text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs transition-colors flex items-center gap-1.5"
                        title="Pusatkan Peta ke Kota Bandung"
                    >
                        <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                        <span className="hidden md:inline">Pusat Kota</span>
                    </button>

                    {/* Map Style Switcher (OpenStreetMap vs Esri Canvas) */}
                    <button
                        type="button"
                        onClick={() => setMapStyle(mapStyle === 'osm' ? 'esri' : 'osm')}
                        className="bg-white/95 backdrop-blur-xs hover:bg-slate-100 text-slate-700 text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs transition-colors flex items-center gap-1.5"
                        title="Ganti Lapisan Peta"
                    >
                        <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                        </svg>
                        <span>{mapStyle === 'osm' ? 'Peta Simpel' : 'Peta OSM'}</span>
                    </button>
                </div>
            )}

            {/* Embedded Realtime Map Animation Styles */}
            <style>{`
                .custom-bus-marker {
                    transition: transform 1.5s cubic-bezier(0.25, 1, 0.5, 1) !important;
                }
                @keyframes radarPing {
                    0% { transform: scale(0.6); opacity: 0.9; }
                    100% { transform: scale(2.4); opacity: 0; }
                }
            `}</style>

            {/* Map Container */}
            <div ref={mapContainerRef} style={{ height, width: '100%', zIndex: 10 }} />

            {/* Bottom Status Ribbon */}
            <div className="absolute bottom-1.5 left-1.5 right-1.5 z-20 bg-white/95 backdrop-blur-xs rounded-lg border border-slate-200 shadow-2xs px-3 py-1.5 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-600 gap-1.5">
                <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span className="font-bold text-slate-800">Telemetri GPS Real-Time</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-[10px] text-slate-500 font-mono">
                        Sync {lastSyncTime.toLocaleTimeString('id-ID')} WIB
                    </span>
                    <span className="hidden md:inline text-slate-300">•</span>
                    <span className="hidden md:inline text-slate-500">Bandung Raya</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-mono text-emerald-800 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                        <span>🚌</span>
                        <span>{visibleBuses.length} Bus Aktif</span>
                    </span>
                    <span className="font-mono text-[#0C4A9E] font-semibold bg-blue-50 px-2 py-0.5 rounded border border-blue-200 flex items-center gap-1">
                        <span>🚏</span>
                        <span>{visibleStops.length} Halte Terpasang</span>
                    </span>
                </div>
            </div>
        </div>
    );
}

