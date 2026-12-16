<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Bus;
use App\Models\DigitalTicket;
use App\Models\TransitRoute;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TicketController extends Controller
{
    public function purchase(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'route_code' => 'nullable|string|exists:transit_routes,code',
            'bus_id' => 'nullable|exists:buses,id',
            'barcode_payload' => 'nullable|string',
            'payment_method' => 'nullable|string',
        ]);

        $user = $request->user('sanctum') ?? $request->user() ?? User::where('role', 'penumpang')->first() ?? User::first();
        $bus = null;
        $route = null;

        // 1. Ekstraksi dari payload barcode bus jika dikirim
        if (!empty($validated['barcode_payload'])) {
            $payloadStr = $validated['barcode_payload'];
            if (str_starts_with($payloadStr, 'LALAMPAH-BUS:')) {
                $parts = explode(':', $payloadStr);
                if (isset($parts[1]) && is_numeric($parts[1])) {
                    $bus = Bus::with('route')->find((int)$parts[1]);
                }
            } elseif (str_contains($payloadStr, 'bus=')) {
                parse_str(parse_url($payloadStr, PHP_URL_QUERY) ?? '', $query);
                if (!empty($query['bus']) && is_numeric($query['bus'])) {
                    $bus = Bus::with('route')->find((int)$query['bus']);
                }
            }
        }

        // 2. Jika bus_id disertakan langsung
        if (!$bus && !empty($validated['bus_id'])) {
            $bus = Bus::with('route')->find($validated['bus_id']);
        }

        if ($bus && $bus->route) {
            $route = $bus->route;
        } elseif (!empty($validated['route_code'])) {
            $route = TransitRoute::where('code', $validated['route_code'])->first();
        }

        // 3. Fallback: jika bus belum ditemukan tetapi rute sudah ada, pilih armada aktif pada rute ini
        if (!$bus && $route) {
            $bus = Bus::where('transit_route_id', $route->id)->where('status', 'active')->first()
                ?? Bus::where('transit_route_id', $route->id)->first()
                ?? Bus::where('status', 'active')->first();
        }

        if (!$route) {
            return response()->json([
                'status' => 'error',
                'message' => 'Rute transit tidak valid atau armada bus tidak ditemukan.',
            ], 422);
        }

        // Cek Kebijakan Transit 2 Jam Bebas Biaya Dishub Bandung
        $activeTicket = null;
        if ($user) {
            $activeTicket = DigitalTicket::where('user_id', $user->id)
                ->where('valid_until', '>', Carbon::now())
                ->where('issued_at', '>=', Carbon::now()->subHours(2))
                ->orderBy('issued_at', 'desc')
                ->first();
        }

        $isTransit = ($activeTicket !== null);
        $fare = $isTransit ? 0 : $route->fare;

        $rawMethod = trim($validated['payment_method'] ?? '');
        $cleanMethod = match (strtolower($rawMethod)) {
            'dana' => 'DANA',
            'shopeepay', 'shopee' => 'ShopeePay',
            'gopay' => 'GoPay',
            'ovo' => 'OVO',
            'bca' => 'BCA',
            'mandiri' => 'Mandiri',
            'bjb' => 'bjb',
            default => !empty($rawMethod) ? $rawMethod : 'DANA',
        };
        $paymentMethod = $isTransit ? 'Transit 2 Jam (Bebas Biaya)' : $cleanMethod;

        // Kebijakan Transit Dishub Bandung: Masa berlaku 2 jam dihitung dari scan/pembelian pertama
        // Jika transit, sisa waktu berkurang (mewarisi issued_at & valid_until awal), BUKAN di-reset dari awal!
        $issuedAt = $isTransit ? Carbon::parse($activeTicket->issued_at) : Carbon::now();
        $validUntil = $isTransit ? Carbon::parse($activeTicket->valid_until) : $issuedAt->copy()->addHours(2);

        $ticket = DigitalTicket::create([
            'ticket_code' => 'TKT-' . strtoupper(Str::random(10)),
            'user_id' => $user?->id,
            'transit_route_id' => $route->id,
            'bus_id' => $bus ? $bus->id : null,
            'fare' => $fare,
            'payment_method' => $paymentMethod,
            'status' => 'active',
            'issued_at' => $issuedAt,
            'valid_until' => $validUntil,
        ]);

        // Selalu perbarui muatan armada bus yang dinaiki (+1 penumpang)
        if ($bus) {
            $newCount = min($bus->capacity, $bus->current_passengers + 1);
            $bus->update([
                'current_passengers' => $newCount,
                'updated_at' => now(),
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => $isTransit ? 'Tiket Transit 2 Jam Bebas Biaya berhasil diterbitkan' : 'Tiket digital QRIS berhasil diterbitkan',
            'data' => $ticket->load([
                'route:id,code,name,origin,destination,fare,color_hex',
                'bus:id,plate_number,operator_name,driver_name',
            ]),
        ], 201);
    }

    /**
     * Endpoint Pembayaran Tiket Khusus Melalui Barcode Armada Bus (1 Bus 1 Barcode Trayek)
     */
    public function payBusBarcode(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'barcode_payload' => 'required|string',
            'payment_method' => 'nullable|string',
        ]);

        $payload = trim($validated['barcode_payload']);
        $bus = null;

        if (str_starts_with($payload, 'LALAMPAH-BUS:')) {
            $parts = explode(':', $payload);
            if (isset($parts[1]) && is_numeric($parts[1])) {
                $bus = Bus::with('route')->find((int)$parts[1]);
            }
        } elseif (str_contains($payload, 'bus=')) {
            parse_str(parse_url($payload, PHP_URL_QUERY) ?? '', $query);
            if (!empty($query['bus']) && is_numeric($query['bus'])) {
                $bus = Bus::with('route')->find((int)$query['bus']);
            }
        }

        if (!$bus) {
            // Coba cari dari plat nomor jika tidak menemukan ID
            $plateCandidates = Bus::with('route')->get();
            foreach ($plateCandidates as $candidate) {
                if (str_contains($payload, $candidate->plate_number)) {
                    $bus = $candidate;
                    break;
                }
            }
        }

        if (!$bus) {
            // Coba cari dari kode rute jika termuat di barcode payload
            $routeCandidates = TransitRoute::all();
            foreach ($routeCandidates as $candidateRoute) {
                if (str_contains(strtoupper($payload), strtoupper($candidateRoute->code))) {
                    $bus = Bus::with('route')->where('transit_route_id', $candidateRoute->id)->first();
                    if ($bus) break;
                }
            }
        }

        if (!$bus || !$bus->route) {
            return response()->json([
                'status' => 'error',
                'message' => 'Barcode armada bus tidak valid atau armada belum terhubung ke trayek resmi.',
            ], 404);
        }

        $user = $request->user('sanctum') ?? $request->user();
        if (!$user && $request->filled('user_id')) {
            $user = User::find($request->input('user_id'));
        }
        $route = $bus->route;

        // Cek Kebijakan Transit 2 Jam Bebas Biaya Dishub Bandung
        $activeTicket = null;
        if ($user) {
            $activeTicket = DigitalTicket::where('user_id', $user->id)
                ->where('valid_until', '>', Carbon::now())
                ->where('issued_at', '>=', Carbon::now()->subHours(2))
                ->orderBy('issued_at', 'desc')
                ->first();
        }

        $isTransit = ($activeTicket !== null);
        $fare = $isTransit ? 0 : $route->fare;

        $rawMethod = trim($validated['payment_method'] ?? '');
        $cleanMethod = match (strtolower($rawMethod)) {
            'dana' => 'DANA',
            'shopeepay', 'shopee' => 'ShopeePay',
            'gopay' => 'GoPay',
            'ovo' => 'OVO',
            'bca' => 'BCA',
            'mandiri' => 'Mandiri',
            'bjb' => 'bjb',
            default => !empty($rawMethod) ? $rawMethod : 'DANA',
        };
        $paymentMethod = $isTransit ? 'Transit 2 Jam (Bebas Biaya)' : $cleanMethod;

        // Kebijakan Transit Dishub Bandung: Masa berlaku 2 jam dihitung dari scan/pembelian pertama
        // Jika transit, sisa waktu berkurang (mewarisi issued_at & valid_until awal), BUKAN di-reset dari awal!
        $issuedAt = $isTransit ? Carbon::parse($activeTicket->issued_at) : Carbon::now();
        $validUntil = $isTransit ? Carbon::parse($activeTicket->valid_until) : $issuedAt->copy()->addHours(2);

        $ticket = DigitalTicket::create([
            'ticket_code' => 'TKT-' . strtoupper(Str::random(10)),
            'user_id' => $user?->id,
            'transit_route_id' => $route->id,
            'bus_id' => $bus->id,
            'fare' => $fare,
            'payment_method' => $paymentMethod,
            'status' => 'active',
            'issued_at' => $issuedAt,
            'valid_until' => $validUntil,
        ]);

        $newCount = min($bus->capacity, $bus->current_passengers + 1);
        $bus->update([
            'current_passengers' => $newCount,
            'updated_at' => now(),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => $isTransit ? "Pindah bus berhasil (Transit 2 Jam Bebas Biaya Rp 0) armada {$bus->plate_number}" : "Pembayaran tiket QRIS armada {$bus->plate_number} berhasil",
            'data' => $ticket->load([
                'route:id,code,name,origin,destination,fare,color_hex',
                'bus:id,plate_number,operator_name,driver_name',
            ]),
        ], 201);
    }

    public function activeTickets(Request $request): JsonResponse
    {
        $tickets = DigitalTicket::where('user_id', $request->user()->id)
            ->where('valid_until', '>', Carbon::now())
            ->where('status', '!=', 'expired')
            ->with([
                'route:id,code,name,origin,destination,fare,color_hex',
                'bus:id,plate_number,operator_name,driver_name',
            ])
            ->orderBy('issued_at', 'desc')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $tickets,
        ]);
    }

    /**
     * Mengambil riwayat seluruh tiket transaksi pengguna (aktif, terpakai, dan kedaluwarsa)
     */
    public function history(Request $request): JsonResponse
    {
        $tickets = DigitalTicket::where('user_id', $request->user()->id)
            ->with([
                'route:id,code,name,origin,destination,fare,color_hex',
                'bus:id,plate_number,operator_name,driver_name',
            ])
            ->orderBy('issued_at', 'desc')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $tickets,
        ]);
    }

    /**
     * Endpoint Validasi Pemindaian Tiket QR oleh Petugas Halte atau Driver Bus
     * Mendukung Penuh Kebijakan Tarif Integrasi Transit 2 Jam Seluruh Moda Dishub
     */
    public function validateTicket(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ticket_code' => 'required|string',
            'bus_id' => 'nullable|exists:buses,id',
        ]);

        $code = strtoupper(trim($validated['ticket_code']));
        $ticket = DigitalTicket::where('ticket_code', $code)
            ->with(['user:id,name', 'route:id,code,name,origin,destination,fare,color_hex', 'bus:id,plate_number,operator_name'])
            ->first();

        if (!$ticket) {
            return response()->json([
                'status' => 'error',
                'code' => 'NOT_FOUND',
                'message' => "Kode tiket '{$code}' tidak terdaftar di sistem Dishub Bandung.",
            ], 404);
        }

        // Cek kedaluwarsa (TTL 2 Jam)
        if ($ticket->valid_until && Carbon::now()->isAfter($ticket->valid_until)) {
            $ticket->update(['status' => 'expired']);
            return response()->json([
                'status' => 'error',
                'code' => 'EXPIRED',
                'message' => 'Tiket kedaluwarsa (Masa berlaku integrasi 2 jam telah habis pada ' . $ticket->valid_until->format('H:i \W\I\B') . ').',
                'ticket_code' => $ticket->ticket_code,
                'status_tiket' => 'expired',
            ], 400);
        }

        $now = Carbon::now();
        $remainingMinutes = (int) round(max(0, $now->diffInMinutes($ticket->valid_until, false)));
        $isTransfer = in_array($ticket->status, ['in_trip', 'used']);

        // Tiket Sah: Update status menjadi 'in_trip' (tetap sah selama rentang 2 jam)
        $ticket->update(['status' => 'in_trip']);

        // Otomatis tambahkan muatan armada (+1)
        $bus = !empty($validated['bus_id'])
            ? Bus::find($validated['bus_id'])
            : ($ticket->bus_id 
                ? Bus::find($ticket->bus_id) 
                : (Bus::where('transit_route_id', $ticket->transit_route_id)->where('status', 'active')->first()
                   ?? Bus::where('transit_route_id', $ticket->transit_route_id)->first()
                   ?? Bus::where('status', 'active')->first()));

        if ($bus) {
            $newCount = min($bus->capacity, $bus->current_passengers + 1);
            $bus->update([
                'current_passengers' => $newCount,
                'updated_at' => now(),
            ]);
            $ticket->update(['bus_id' => $bus->id]);
        }

        $msg = $isTransfer
            ? "Transfer Antar Moda Dishub Sah (Bebas Biaya). Sisa masa berlaku tiket: {$remainingMinutes} menit lagi (berlaku s.d. " . $ticket->valid_until->format('H:i \W\I\B') . ")."
            : "Tiket Sah & Resmi. Selamat menikmati perjalanan angkutan Dishub Bandung (Berlaku 2 jam s.d. " . $ticket->valid_until->format('H:i \W\I\B') . ").";

        return response()->json([
            'status' => 'success',
            'code' => 'VALID',
            'is_transfer' => $isTransfer,
            'remaining_minutes' => $remainingMinutes,
            'message' => $msg,
            'ticket_code' => $ticket->ticket_code,
            'status_tiket' => 'in_trip',
            'data' => [
                'ticket_code' => $ticket->ticket_code,
                'is_transfer' => $isTransfer,
                'remaining_minutes' => $remainingMinutes,
                'passenger_name' => $ticket->user ? $ticket->user->name : 'Penumpang Umum',
                'route' => $ticket->route ? [
                    'id' => $ticket->route->id,
                    'code' => $ticket->route->code,
                    'name' => $ticket->route->name,
                    'origin' => $ticket->route->origin,
                    'destination' => $ticket->route->destination,
                    'fare' => $ticket->route->fare,
                    'color_hex' => $ticket->route->color_hex,
                ] : null,
                'bus' => $bus ? [
                    'id' => $bus->id,
                    'plate_number' => $bus->plate_number,
                    'operator_name' => $bus->operator_name,
                ] : null,
                'bus_passenger_count' => $bus ? $bus->current_passengers : null,
                'scanned_at' => Carbon::now()->toIso8601String(),
            ],
        ]);
    }
}
