<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BusController;
use App\Http\Controllers\Api\CampaignController;
use App\Http\Controllers\Api\NewsController;
use App\Http\Controllers\Api\RouteController;
use App\Http\Controllers\Api\TicketController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // 1. Autentikasi Penumpang & Operator Android (Dengan Rate Limiting Anti Brute-Force)
    Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:6,1');
    Route::post('/auth/google', [AuthController::class, 'googleLogin'])->middleware('throttle:10,1');
    Route::post('/auth/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');

    // 2. Data Transit & Armada Publik
    Route::get('/routes', [RouteController::class, 'index']);
    Route::get('/routes/{code}', [RouteController::class, 'show']);
    Route::get('/buses', [BusController::class, 'index']);
    Route::get('/buses/live', [BusController::class, 'liveLocations']);
    Route::get('/buses/{id}', [BusController::class, 'show'])->whereNumber('id');
    Route::get('/buses/{id}/barcode', [BusController::class, 'barcode'])->whereNumber('id');
    Route::post('/buses/{id}/onboard-sync', [BusController::class, 'syncFromOnboard'])->whereNumber('id');
    Route::get('/telemetry/live', [\App\Http\Controllers\WebOperationalController::class, 'liveTelemetry']);
    Route::get('/news', [NewsController::class, 'index']);
    Route::get('/campaigns', [CampaignController::class, 'index']);
    Route::get('/campaigns/active', [CampaignController::class, 'active']);

    // Pembayaran & Validasi Tiket Onboard (Mendukung scan QRIS & Barcode langsung oleh Penumpang/Mesin Validasi)
    Route::post('/tickets/purchase', [TicketController::class, 'purchase']);
    Route::post('/tickets/pay-bus-barcode', [TicketController::class, 'payBusBarcode']);
    Route::post('/tickets/validate', [TicketController::class, 'validateTicket']);

    // Web Mobile QR Gateway for Passengers / Demonstration
    Route::match(['GET', 'POST'], '/pay-bus', function (\Illuminate\Http\Request $request) {
        $busId = (int) ($request->query('bus') ?? $request->input('bus') ?? 1);
        $bus = \App\Models\Bus::with('route')->find($busId) ?? \App\Models\Bus::with('route')->first();

        if (!$bus) {
            return response('Armada Bus tidak ditemukan.', 404);
        }

        $user = $request->user() ?? \App\Models\User::where('role', 'penumpang')->first() ?? \App\Models\User::find(12) ?? \App\Models\User::first();
        $fare = $bus->route?->fare ?? 5000;
        $reqMethod = $request->input('payment_method') ?? $request->query('method');
        $selectedMethod = !empty($reqMethod) ? $reqMethod : 'DANA';

        $ticket = \App\Models\DigitalTicket::create([
            'ticket_code' => 'TKT-' . strtoupper(\Illuminate\Support\Str::random(10)),
            'user_id' => $user?->id,
            'transit_route_id' => $bus->transit_route_id ?? 1,
            'bus_id' => $bus->id,
            'fare' => $fare,
            'payment_method' => $selectedMethod,
            'status' => 'active',
            'issued_at' => \Carbon\Carbon::now(),
            'valid_until' => \Carbon\Carbon::now()->addHours(2),
        ]);

        if ($bus->capacity > 0) {
            $bus->current_passengers = min($bus->capacity, ($bus->current_passengers ?? 0) + 1);
            $bus->save();
        }

        $busPlate = htmlspecialchars($bus->plate_number ?? 'D 7812 AB');
        $routeName = htmlspecialchars($bus->route?->name ?? 'Koridor 1');
        $ticketCode = htmlspecialchars($ticket->ticket_code);
        $userName = htmlspecialchars($user?->name ?? 'Pengguna Lalampah');
        $userBadge = $user?->username ? '@' . htmlspecialchars($user->username) : ($user?->nip ? 'NIP: ' . htmlspecialchars($user->nip) : 'USER ID #' . ($user?->id ?? 12));
        $fareFormatted = number_format($fare, 0, ',', '.');
        $timeFormatted = \Carbon\Carbon::now()->timezone('Asia/Jakarta')->format('H:i:s');

        return response(<<<HTML
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Lalampah - Pembayaran Berhasil</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #F0FDF4; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; }
        .card { background: white; border-radius: 24px; padding: 32px 24px; max-width: 400px; width: 100%; box-shadow: 0 20px 40px rgba(16, 185, 129, 0.12); border: 1.5px solid #A7F3D0; text-align: center; }
        .icon-circle { width: 68px; height: 68px; background: #DCFCE7; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; font-size: 32px; color: #10B981; }
        .badge { display: inline-block; background: #E0F2FE; color: #0284C7; font-size: 11px; font-weight: 800; padding: 4px 12px; border-radius: 999px; margin-bottom: 12px; letter-spacing: 0.5px; }
        h1 { font-size: 20px; color: #0F172A; font-weight: 800; margin-bottom: 6px; }
        p.sub { font-size: 13px; color: #64748B; margin-bottom: 20px; line-height: 1.4; }
        .ticket-box { background: #F8FAFC; border: 1.5px dashed #CBD5E1; border-radius: 16px; padding: 16px; margin-bottom: 20px; text-align: left; }
        .row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 12px; }
        .row:last-child { margin-bottom: 0; }
        .label { color: #64748B; }
        .val { font-weight: 700; color: #0F172A; text-align: right; }
        .val.code { font-family: monospace; color: #0C4A9E; font-size: 13px; }
        .val.price { color: #059669; font-size: 15px; }
        .banner-alert { background: #ECFDF5; border: 1px solid #6EE7B7; border-radius: 12px; padding: 12px; font-size: 12px; color: #065F46; font-weight: 600; margin-bottom: 20px; }
        .btn { display: block; width: 100%; background: #10B981; color: white; padding: 14px; border-radius: 14px; font-size: 14px; font-weight: 700; text-decoration: none; border: none; cursor: pointer; transition: all 0.2s; }
        .btn:hover { background: #059669; }
    </style>
</head>
<body>
    <div class="card">
        <div class="icon-circle">✓</div>
        <div class="badge">PEMBAYARAN ONBOARD SAH</div>
        <h1>Tiket Berhasil Dibeli!</h1>
        <p class="sub">Selamat menikmati perjalanan dengan Lalampah Transport.</p>

        <div class="banner-alert">
            🔔 Notifikasi pembayaran &amp; popup telah muncul di layar kabin bus!
        </div>

        <div class="ticket-box">
            <div class="row">
                <span class="label">Kode Tiket</span>
                <span class="val code">{$ticketCode}</span>
            </div>
            <div class="row">
                <span class="label">Penumpang</span>
                <span class="val">{$userName} ({$userBadge})</span>
            </div>
            <div class="row">
                <span class="label">Armada Bus</span>
                <span class="val">{$busPlate} • {$routeName}</span>
            </div>
            <div class="row">
                <span class="label">Metode Bayar</span>
                <span class="val">{$selectedMethod}</span>
            </div>
            <div class="row">
                <span class="label">Waktu Scan</span>
                <span class="val">{$timeFormatted} WIB</span>
            </div>
            <div class="row" style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #E2E8F0;">
                <span class="label">Total Tarif</span>
                <span class="val price">Rp {$fareFormatted}</span>
            </div>
        </div>

        <a href="/api/v1/pay-bus?bus={$busId}" class="btn">+ Beli / Scan 1 Tiket Lagi</a>
    </div>
</body>
</html>
HTML);
    });

    // 3. Endpoint Terproteksi (Sanctum Token)
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/profile', [AuthController::class, 'profile']);
        Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // Manajemen Armada Bus REST API (Operator & Superadmin)
        Route::post('/buses', [BusController::class, 'store'])
            ->middleware('role:operator,superadmin');
        Route::put('/buses/{id}', [BusController::class, 'update'])
            ->whereNumber('id')
            ->middleware('role:operator,superadmin');
        Route::delete('/buses/{id}', [BusController::class, 'destroy'])
            ->whereNumber('id')
            ->middleware('role:operator,superadmin');
        Route::post('/buses/{id}/assign-driver', [BusController::class, 'assignDriver'])
            ->whereNumber('id')
            ->middleware('role:operator,superadmin');

        // Tiket Aktif / Riwayat Penumpang
        Route::get('/tickets/active', [TicketController::class, 'activeTickets']);
        Route::get('/tickets/history', [TicketController::class, 'history']);

        // Telematika GPS Driver (FR-DRV-002 & UC-03)
        Route::post('/buses/telematics', [BusController::class, 'updateTelematics'])
            ->middleware('role:pengemudi,operator,superadmin');
        Route::post('/buses/{id}/telematics', [BusController::class, 'updateBusTelematicsById'])
            ->whereNumber('id')
            ->middleware('role:pengemudi,operator,superadmin');
        Route::post('/driver/sos', [BusController::class, 'driverSos'])
            ->middleware('role:pengemudi,operator,superadmin');
        Route::post('/driver/duty', [BusController::class, 'driverDuty'])
            ->middleware('role:pengemudi,operator,superadmin');
    });
});
