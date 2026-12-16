<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Bus;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class BusController extends Controller
{
    /**
     * Endpoint Manajemen Armada: Daftar Seluruh Bus dengan Filter, Pencarian, & Statistik
     */
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $routeId = $request->query('route_id');
        $operator = $request->query('operator');
        $search = $request->query('search');

        $query = Bus::with([
            'route:id,code,name,origin,destination,fare,color_hex',
            'driver:id,name,email,phone,role'
        ]);

        if (!empty($status) && $status !== 'all') {
            $query->where('status', $status);
        }

        if (!empty($routeId)) {
            $query->where('transit_route_id', $routeId);
        }

        if (!empty($operator)) {
            $query->where('operator_name', 'like', "%{$operator}%");
        }

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('plate_number', 'like', "%{$search}%")
                  ->orWhere('driver_name', 'like', "%{$search}%")
                  ->orWhere('operator_name', 'like', "%{$search}%");
            });
        }

        $buses = $query->orderBy('plate_number')->get();

        // Rekapitulasi Statistik Armada
        $totalBuses = $buses->count();
        $activeCount = $buses->where('status', 'active')->count();
        $idleCount = $buses->where('status', 'idle')->count();
        $maintenanceCount = $buses->where('status', 'maintenance')->count();
        $totalCapacity = $buses->sum('capacity');
        $totalPassengers = $buses->sum('current_passengers');
        $occupancyPercent = $totalCapacity > 0 ? round(($totalPassengers / $totalCapacity) * 100, 1) : 0;

        return response()->json([
            'status' => 'success',
            'data' => $buses,
            'meta' => [
                'total_buses' => $totalBuses,
                'active_buses' => $activeCount,
                'idle_buses' => $idleCount,
                'maintenance_buses' => $maintenanceCount,
                'total_capacity' => $totalCapacity,
                'total_passengers' => $totalPassengers,
                'avg_occupancy_percent' => $occupancyPercent,
            ]
        ]);
    }

    /**
     * Endpoint Monitoring Live Lokasi Seluruh Bus untuk Penumpang & Peta Real-Time
     */
    public function liveLocations(): JsonResponse
    {
        $status = request()->query('status');
        $query = Bus::with('route:id,code,name,origin,destination,fare,color_hex');
        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }
        $buses = $query->get();

        return response()->json([
            'status' => 'success',
            'data' => $buses,
        ]);
    }

    /**
     * Endpoint Detail Armada Bus Berdasarkan ID
     */
    public function show(int $id): JsonResponse
    {
        $bus = Bus::with([
            'route:id,code,name,origin,destination,fare,color_hex',
            'driver:id,name,email,phone,role',
            'tickets' => function ($q) {
                $q->with('user:id,name,username,nip,email,role')->latest()->take(20);
            }
        ])->find($id);

        if (!$bus) {
            return response()->json([
                'status' => 'error',
                'message' => "Armada bus dengan ID {$id} tidak ditemukan.",
            ], 404);
        }

        $occupancy = $bus->capacity > 0 ? round(($bus->current_passengers / $bus->capacity) * 100, 1) : 0;
        $kirStatus = 'Tidak Terdata';
        if ($bus->kir_expiry_date) {
            $kirDate = Carbon::parse($bus->kir_expiry_date);
            $kirStatus = $kirDate->isPast() ? 'KADALUWARSA (DILARANG JALAN)' : 'AKTIF / LAYAK JALAN';
        }

        return response()->json([
            'status' => 'success',
            'data' => $bus,
            'summary' => [
                'occupancy_percent' => $occupancy,
                'kir_status' => $kirStatus,
                'is_sos_active' => ($bus->sos_triggered_at !== null),
                'barcode_payload' => $bus->payment_qr_code,
            ]
        ]);
    }

    /**
     * Endpoint Penambahan Armada Bus Baru (REST API Management)
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'plate_number' => 'required|string|max:20|unique:buses,plate_number',
            'operator_name' => 'required|string|max:100',
            'transit_route_id' => 'required|exists:transit_routes,id',
            'capacity' => 'required|integer|min:10|max:100',
            'status' => 'required|in:active,idle,maintenance',
            'driver_id' => 'nullable|exists:users,id',
            'driver_name' => 'nullable|string|max:100',
            'kir_expiry_date' => 'nullable|date',
            'current_lat' => 'nullable|numeric|between:-90,90',
            'current_lng' => 'nullable|numeric|between:-180,180',
        ]);

        $driverName = $validated['driver_name'] ?? null;
        if (!empty($validated['driver_id']) && empty($driverName)) {
            $driverUser = User::find($validated['driver_id']);
            $driverName = $driverUser?->name;
        }

        $bus = Bus::create([
            'plate_number' => strtoupper(trim($validated['plate_number'])),
            'operator_name' => $validated['operator_name'],
            'transit_route_id' => $validated['transit_route_id'],
            'capacity' => $validated['capacity'],
            'status' => $validated['status'],
            'driver_id' => $validated['driver_id'] ?? null,
            'driver_name' => $driverName ?? 'Belum Ditugaskan',
            'kir_expiry_date' => $validated['kir_expiry_date'] ?? null,
            'current_lat' => $validated['current_lat'] ?? -6.9175,
            'current_lng' => $validated['current_lng'] ?? 107.6191,
            'current_passengers' => 0,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => "Armada bus {$bus->plate_number} berhasil didaftarkan.",
            'data' => $bus->load('route:id,code,name,origin,destination,fare,color_hex', 'driver:id,name,email'),
        ], 201);
    }

    /**
     * Endpoint Pembaruan Data Armada Bus (REST API Management)
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $bus = Bus::findOrFail($id);

        $validated = $request->validate([
            'plate_number' => ['sometimes', 'string', 'max:20', Rule::unique('buses', 'plate_number')->ignore($bus->id)],
            'operator_name' => 'sometimes|string|max:100',
            'transit_route_id' => 'sometimes|exists:transit_routes,id',
            'capacity' => 'sometimes|integer|min:10|max:100',
            'status' => 'sometimes|in:active,idle,maintenance',
            'driver_id' => 'nullable|exists:users,id',
            'driver_name' => 'nullable|string|max:100',
            'kir_expiry_date' => 'nullable|date',
            'current_passengers' => 'nullable|integer|min:0',
            'current_lat' => 'nullable|numeric|between:-90,90',
            'current_lng' => 'nullable|numeric|between:-180,180',
        ]);

        if (isset($validated['plate_number'])) {
            $validated['plate_number'] = strtoupper(trim($validated['plate_number']));
        }

        if (isset($validated['driver_id'])) {
            if (!empty($validated['driver_id']) && empty($validated['driver_name'])) {
                $driverUser = User::find($validated['driver_id']);
                $validated['driver_name'] = $driverUser?->name ?? 'Belum Ditugaskan';
            } elseif (empty($validated['driver_id'])) {
                $validated['driver_name'] = 'Belum Ditugaskan';
            }
        }

        if (isset($validated['current_passengers'])) {
            $cap = $validated['capacity'] ?? $bus->capacity;
            $validated['current_passengers'] = min($cap, max(0, $validated['current_passengers']));
        }

        $bus->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => "Data armada {$bus->plate_number} berhasil diperbarui.",
            'data' => $bus->fresh()->load('route:id,code,name,origin,destination,fare,color_hex', 'driver:id,name,email'),
        ]);
    }

    /**
     * Endpoint Penghapusan Armada Bus dari Sistem (REST API Management)
     */
    public function destroy(int $id): JsonResponse
    {
        $bus = Bus::findOrFail($id);
        $plate = $bus->plate_number;
        $bus->delete();

        return response()->json([
            'status' => 'success',
            'message' => "Armada bus '{$plate}' berhasil dihapus dari sistem operasional.",
        ]);
    }

    /**
     * Endpoint Khusus Mengambil Barcode Spesifik Unit Bus
     */
    public function barcode(int $id): JsonResponse
    {
        $bus = Bus::with('route:id,code,name,origin,destination,fare,color_hex')->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => [
                'bus_id' => $bus->id,
                'plate_number' => $bus->plate_number,
                'operator_name' => $bus->operator_name,
                'driver_name' => $bus->driver_name,
                'route' => $bus->route,
                'barcode_payload' => $bus->payment_qr_code,
                'fare' => $bus->route?->fare ?? 5000,
            ]
        ]);
    }

    /**
     * Endpoint Penugasan Pengemudi ke Armada Bus
     */
    public function assignDriver(Request $request, int $id): JsonResponse
    {
        $bus = Bus::findOrFail($id);

        $validated = $request->validate([
            'driver_id' => 'nullable|exists:users,id',
        ]);

        $driverId = $validated['driver_id'] ?? null;
        $driverName = 'Belum Ditugaskan';

        if ($driverId) {
            $driver = User::findOrFail($driverId);
            $driverName = $driver->name;
        }

        $bus->update([
            'driver_id' => $driverId,
            'driver_name' => $driverName,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => $driverId ? "Pengemudi {$driverName} berhasil ditugaskan ke armada {$bus->plate_number}." : "Penugasan pengemudi pada armada {$bus->plate_number} telah dicabut.",
            'data' => $bus->fresh()->load('route:id,code,name,origin,destination,fare,color_hex', 'driver:id,name,email,phone'),
        ]);
    }

    /**
     * FR-DRV-002 & UC-03: Penyiaran Telematika Posisi Bus oleh Pengemudi
     * Menerima payload geolokasi latar belakang setiap 5 detik
     */
    public function updateTelematics(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'plate_number' => 'required|string|exists:buses,plate_number',
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'current_passengers' => 'nullable|integer|min:0',
            'speed_kmh' => 'nullable|numeric|min:0',
            'status' => 'nullable|in:active,idle,maintenance',
        ]);

        $bus = Bus::where('plate_number', strtoupper($validated['plate_number']))->firstOrFail();

        $updateData = [
            'current_lat' => $validated['latitude'],
            'current_lng' => $validated['longitude'],
            'updated_at' => now(),
        ];

        if (isset($validated['current_passengers'])) {
            $updateData['current_passengers'] = min($bus->capacity, max(0, $validated['current_passengers']));
        }

        if (isset($validated['status'])) {
            $updateData['status'] = $validated['status'];
        }

        $bus->update($updateData);

        return response()->json([
            'status' => 'success',
            'message' => "Telematika armada {$bus->plate_number} berhasil diperbarui",
            'data' => [
                'plate_number' => $bus->plate_number,
                'current_lat' => (float) $bus->current_lat,
                'current_lng' => (float) $bus->current_lng,
                'current_passengers' => $bus->current_passengers,
                'capacity' => $bus->capacity,
                'status' => $bus->status,
                'updated_at' => $bus->updated_at->toIso8601String(),
            ]
        ]);
    }

    /**
     * Update Telematika Berdasarkan ID Bus
     */
    public function updateBusTelematicsById(Request $request, int $id): JsonResponse
    {
        $bus = Bus::findOrFail($id);

        $validated = $request->validate([
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'current_passengers' => 'nullable|integer|min:0',
            'speed_kmh' => 'nullable|numeric|min:0',
            'status' => 'nullable|in:active,idle,maintenance',
        ]);

        $updateData = [
            'current_lat' => $validated['latitude'],
            'current_lng' => $validated['longitude'],
            'updated_at' => now(),
        ];

        if (isset($validated['current_passengers'])) {
            $updateData['current_passengers'] = min($bus->capacity, max(0, $validated['current_passengers']));
        }

        if (isset($validated['status'])) {
            $updateData['status'] = $validated['status'];
        }

        $bus->update($updateData);

        return response()->json([
            'status' => 'success',
            'message' => "Telematika armada {$bus->plate_number} berhasil diperbarui.",
            'data' => [
                'bus_id' => $bus->id,
                'plate_number' => $bus->plate_number,
                'current_lat' => (float) $bus->current_lat,
                'current_lng' => (float) $bus->current_lng,
                'current_passengers' => $bus->current_passengers,
                'capacity' => $bus->capacity,
                'status' => $bus->status,
                'updated_at' => $bus->updated_at->toIso8601String(),
            ]
        ]);
    }

    /**
     * Endpoint Sinkronisasi Real-Time Onboard Tablet (Driver Shift Handover & Telematika)
     */
    public function syncFromOnboard(Request $request, int $id): JsonResponse
    {
        $bus = Bus::findOrFail($id);

        $validated = $request->validate([
            'driver_id' => 'nullable|integer',
            'driver_name' => 'nullable|string|max:255',
            'driver_nip' => 'nullable|string|max:50',
            'current_passengers' => 'nullable|integer|min:0',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'status' => 'nullable|in:active,idle,maintenance',
        ]);

        $updateData = ['updated_at' => now()];

        if (!empty($validated['driver_id'])) {
            $updateData['driver_id'] = $validated['driver_id'];
        }
        if (!empty($validated['driver_name'])) {
            $updateData['driver_name'] = $validated['driver_name'];
        }
        if (isset($validated['current_passengers'])) {
            $updateData['current_passengers'] = min($bus->capacity, max(0, $validated['current_passengers']));
        }
        if (isset($validated['latitude'])) {
            $updateData['current_lat'] = $validated['latitude'];
        }
        if (isset($validated['longitude'])) {
            $updateData['current_lng'] = $validated['longitude'];
        }
        if (!empty($validated['status'])) {
            $updateData['status'] = $validated['status'];
        }

        $bus->update($updateData);

        return response()->json([
            'status' => 'success',
            'message' => 'Onboard telemetry & driver shift synced',
            'data' => [
                'id' => $bus->id,
                'plate_number' => $bus->plate_number,
                'driver_name' => $bus->driver_name,
                'driver_id' => $bus->driver_id,
                'current_passengers' => $bus->current_passengers,
                'status' => $bus->status,
            ]
        ]);
    }

    /**
     * FR-DRV-004: Panic SOS Darurat Driver
     */
    public function driverSos(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'bus_id' => 'required|exists:buses,id',
            'reason' => 'nullable|string|max:255',
        ]);

        $bus = Bus::findOrFail($validated['bus_id']);
        $bus->update([
            'sos_triggered_at' => now(),
            'sos_reason' => $validated['reason'] ?? 'Darurat di Jalan / Sinyal Panic SOS Supir',
        ]);

        return response()->json([
            'status' => 'success',
            'message' => "Sinyal Panic SOS berhasil dikirim untuk armada {$bus->plate_number}",
            'data' => [
                'bus_id' => $bus->id,
                'plate_number' => $bus->plate_number,
                'sos_triggered_at' => $bus->sos_triggered_at?->toIso8601String(),
                'sos_reason' => $bus->sos_reason,
            ]
        ]);
    }

    /**
     * FR-DRV-001: Mulai / Selesai Dinas Pengemudi
     */
    public function driverDuty(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'bus_id' => 'required|exists:buses,id',
            'action' => 'required|in:start,stop',
        ]);

        $bus = Bus::findOrFail($validated['bus_id']);
        $user = $request->user();

        if ($validated['action'] === 'start') {
            $bus->update([
                'status' => 'active',
                'driver_name' => $user->name,
                'driver_id' => $user->id,
                'updated_at' => now(),
            ]);
            $msg = "Dinas dimulai untuk armada {$bus->plate_number}";
        } else {
            $bus->update([
                'status' => 'idle',
                'current_passengers' => 0,
                'updated_at' => now(),
            ]);
            $msg = "Dinas diakhiri untuk armada {$bus->plate_number}";
        }

        return response()->json([
            'status' => 'success',
            'message' => $msg,
            'data' => [
                'bus_id' => $bus->id,
                'plate_number' => $bus->plate_number,
                'status' => $bus->status,
                'driver_name' => $bus->driver_name,
            ]
        ]);
    }
}
