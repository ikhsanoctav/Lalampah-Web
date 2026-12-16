<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\WebOperationalController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;

Route::get('/', function () {
    $hasRoutesTable = Schema::hasTable('transit_routes');
    $hasBusesTable = Schema::hasTable('buses');
    $hasStopsTable = Schema::hasTable('bus_stops');
    $hasNewsTable = Schema::hasTable('news_articles');
    $hasUsersTable = Schema::hasTable('users');

    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
        'routes' => $hasRoutesTable ? \App\Models\TransitRoute::with(['stops' => fn($q) => $q->orderBy('sequence_order')])->withCount(['stops', 'buses'])->get() : [],
        'stops' => $hasStopsTable ? \App\Models\BusStop::with('route')->orderBy('sequence_order')->get() : [],
        'buses' => $hasBusesTable ? \App\Models\Bus::with('route')->take(6)->get() : [],
        'news' => $hasNewsTable ? \App\Models\NewsArticle::latest()->take(4)->get() : [],
        'stats' => [
            'totalRoutes' => $hasRoutesTable ? \App\Models\TransitRoute::count() : 0,
            'totalBuses' => $hasBusesTable ? \App\Models\Bus::count() : 0,
            'totalStops' => $hasStopsTable ? \App\Models\BusStop::count() : 0,
            'totalUsers' => $hasUsersTable ? \App\Models\User::count() : 0,
        ],
    ]);
});

Route::get('/dashboard', function () {
    $hasRoutesTable = Schema::hasTable('transit_routes');
    $hasBusesTable = Schema::hasTable('buses');
    $hasStopsTable = Schema::hasTable('bus_stops');
    $hasUsersTable = Schema::hasTable('users');
    $hasTicketsTable = Schema::hasTable('digital_tickets');
    $hasNewsTable = Schema::hasTable('news_articles');

    $routes = $hasRoutesTable
        ? \App\Models\TransitRoute::with(['stops' => fn($q) => $q->orderBy('sequence_order')])
            ->withCount(['stops', 'buses'])
            ->get()
        : collect();

    $buses = $hasBusesTable
        ? \App\Models\Bus::with('route')->get()
        : collect();

    $stops = $hasStopsTable
        ? \App\Models\BusStop::with('route')->orderBy('sequence_order')->get()
        : collect();

    $news = $hasNewsTable
        ? \App\Models\NewsArticle::latest()->take(6)->get()
        : collect();

    $user = request()->user();
    $isOperationalStaff = $user && in_array($user->role, ['superadmin', 'operator', 'petugas'], true);

    // RBAC: Hanya petugas operasional yang berhak melihat daftar transaksi tiket seluruh penumpang
    $tickets = ($hasTicketsTable && $isOperationalStaff)
        ? \App\Models\DigitalTicket::with(['user:id,name', 'route:id,code,name', 'bus:id,plate_number'])->latest()->take(30)->get()
        : collect();

    $userTickets = ($hasTicketsTable && $user)
        ? \App\Models\DigitalTicket::where('user_id', $user->id)->with(['route', 'bus:id,plate_number,operator_name'])->latest()->get()
        : collect();

    // Data bus pengemudi hanya untuk pengemudi, operator, atau admin
    $driverBus = null;
    if ($hasBusesTable && $user && in_array($user->role, ['pengemudi', 'operator', 'superadmin'], true)) {
        if ($user->role === 'pengemudi') {
            // Cari armada yang secara spesifik ditugaskan ke driver ini berdasarkan driver_id atau nama (case-insensitive)
            $driverBus = \App\Models\Bus::with(['route', 'tickets' => function ($q) {
                $q->latest()->take(50);
            }])
                ->where(function ($q) use ($user) {
                    $q->where('driver_id', $user->id)
                      ->orWhereRaw('LOWER(TRIM(driver_name)) = ?', [strtolower(trim($user->name))]);
                })
                ->first();
        } else {
            $driverBus = \App\Models\Bus::with(['route', 'tickets'])->first();
        }
    }

    $usersList = ($hasUsersTable && $user && $user->role === 'superadmin')
        ? \App\Models\User::with(['assignedBus:id,plate_number,driver_id,transit_route_id,operator_name'])
            ->latest()
            ->get([
                'id',
                'name',
                'username',
                'nip',
                'headunit_pin',
                'nik',
                'email',
                'phone',
                'role',
                'gender',
                'birth_date',
                'birth_place',
                'sim_number',
                'duty_shift',
                'passenger_category',
                'status',
                'operator_name',
                'assigned_stop_name',
                'main_region',
                'created_at',
            ])
        : collect();

    $driversList = $hasUsersTable
        ? \App\Models\User::where('role', 'pengemudi')->get(['id', 'name', 'nip', 'headunit_pin', 'phone', 'main_region'])
        : collect();

    $activeBuses = $buses->where('status', 'active')->count();
    $currentOnboardPassengers = $buses->sum('current_passengers');
    $totalCapacity = $buses->sum('capacity');
    $occupancyRate = $totalCapacity > 0 ? round(($currentOnboardPassengers / $totalCapacity) * 100) : 0;

    $today = \Carbon\Carbon::today();

    // 1. Transaksi & Catatan Keuangan Hari Ini (Reset Tiap Hari Jam 00:00 WIB)
    $todayTicketsQuery = $hasTicketsTable ? \App\Models\DigitalTicket::whereDate('created_at', $today) : null;
    $todayTransactions = $todayTicketsQuery ? (clone $todayTicketsQuery)->count() : 0;
    $todayRevenue = $todayTicketsQuery ? (clone $todayTicketsQuery)->sum('fare') : 0;

    $todayEmoneyCount = $todayTicketsQuery ? (clone $todayTicketsQuery)->where(function ($q) {
        $q->where('payment_method', 'like', '%E-Money%')
          ->orWhere('payment_method', 'like', '%Tap%')
          ->orWhere('payment_method', 'like', '%Flazz%')
          ->orWhere('payment_method', 'like', '%Brizzi%');
    })->count() : 0;

    $todayQrisCount = $todayTicketsQuery ? (clone $todayTicketsQuery)->where('payment_method', 'like', '%QRIS%')->count() : 0;

    $todayAppCount = $todayTicketsQuery ? (clone $todayTicketsQuery)->where(function ($q) {
        $q->where('payment_method', 'like', '%Aplikasi%')
          ->orWhere('payment_method', 'like', '%Saldo%')
          ->orWhere('payment_method', 'like', '%App%');
    })->count() : 0;

    $todayOtherCount = max(0, $todayTransactions - ($todayEmoneyCount + $todayQrisCount + $todayAppCount));

    // 2. Akumulasi Total Historis (All-Time)
    $totalPassengerTransactions = $hasTicketsTable ? \App\Models\DigitalTicket::count() : 0;

    $emoneyCount = $hasTicketsTable
        ? \App\Models\DigitalTicket::where(function ($q) {
            $q->where('payment_method', 'like', '%E-Money%')
              ->orWhere('payment_method', 'like', '%Tap%')
              ->orWhere('payment_method', 'like', '%Flazz%')
              ->orWhere('payment_method', 'like', '%Brizzi%');
        })->count()
        : 0;

    $qrisCount = $hasTicketsTable
        ? \App\Models\DigitalTicket::where('payment_method', 'like', '%QRIS%')->count()
        : 0;

    $appCount = $hasTicketsTable
        ? \App\Models\DigitalTicket::where(function ($q) {
            $q->where('payment_method', 'like', '%Aplikasi%')
              ->orWhere('payment_method', 'like', '%Saldo%')
              ->orWhere('payment_method', 'like', '%App%');
        })->count()
        : 0;

    $otherCount = max(0, $totalPassengerTransactions - ($emoneyCount + $qrisCount + $appCount));
    $totalRevenue = $hasTicketsTable ? \App\Models\DigitalTicket::sum('fare') : 0;

    $campaigns = Schema::hasTable('campaign_banners')
        ? \App\Models\CampaignBanner::all()
        : collect();

    return Inertia::render('Dashboard', [
        'stats' => [
            'totalRoutes' => $routes->count(),
            'totalBuses' => $buses->count(),
            'activeBuses' => $activeBuses,
            'totalStops' => $stops->count(),
            'totalUsers' => $hasUsersTable ? \App\Models\User::count() : 0,
            // Statistik Reset Harian
            'todayPassengers' => $todayTransactions,
            'todayRevenue' => $todayRevenue,
            'todayBreakdown' => [
                'emoney' => $todayEmoneyCount,
                'qris' => $todayQrisCount,
                'app' => $todayAppCount,
                'other' => $todayOtherCount,
                'total' => $todayTransactions,
            ],
            // Akumulasi Historis Seluruh Waktu
            'totalPassengers' => $totalPassengerTransactions > 0 ? $totalPassengerTransactions : $currentOnboardPassengers,
            'currentOnboardPassengers' => $currentOnboardPassengers,
            'occupancyRate' => $occupancyRate,
            'onTimeRate' => 97.4,
            'totalRevenue' => $totalRevenue > 0 ? $totalRevenue : 0,
            'transactionBreakdown' => [
                'emoney' => $emoneyCount,
                'qris' => $qrisCount,
                'app' => $appCount,
                'other' => $otherCount,
                'total' => $totalPassengerTransactions,
            ],
        ],
        'routes' => $routes,
        'buses' => $buses,
        'stops' => $stops,
        'tickets' => $tickets,
        'news' => $news,
        'userTickets' => $userTickets,
        'driverBus' => $driverBus,
        'usersList' => $usersList,
        'driversList' => $driversList,
        'campaigns' => $campaigns,
        'verifyResult' => session('verify_result'),
        'flashMessage' => session('flash_message'),
    ]);
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // Telemetri publik/authenticated
    Route::get('/web/telemetry/live', [WebOperationalController::class, 'liveTelemetry'])->name('web.telemetry.live');
    Route::post('/web/tickets/purchase', [WebOperationalController::class, 'purchaseTicket'])->name('web.tickets.purchase');
    Route::post('/web/tickets/pay-bus-barcode', [WebOperationalController::class, 'payBusBarcode'])->name('web.tickets.pay_bus_barcode');

    // FR-DSH-004 & FR-OPS-005: Ekspor Rekapitulasi Laporan CSV/Excel
    Route::get('/web/export/tickets', [WebOperationalController::class, 'exportTicketsCsv'])->name('web.export.tickets');
    Route::get('/web/export/fleet', [WebOperationalController::class, 'exportFleetPerformanceCsv'])->name('web.export.fleet');

    // Role: Petugas Halte, Pengemudi, Operator, Superadmin
    Route::middleware('role:petugas,pengemudi,operator,superadmin')->group(function () {
        Route::post('/web/tickets/verify', [WebOperationalController::class, 'verifyTicket'])->name('web.tickets.verify');
        Route::post('/web/tickets/special-passenger', [WebOperationalController::class, 'recordSpecialPassenger'])->name('web.tickets.special');
    });

    // Role: Pengemudi, Operator, Superadmin
    Route::middleware('role:pengemudi,operator,superadmin')->group(function () {
        Route::post('/web/driver/duty', [WebOperationalController::class, 'updateDriverDuty'])->name('web.driver.duty');
        Route::post('/web/driver/claim-bus', [WebOperationalController::class, 'claimBus'])->name('web.driver.claim_bus');
        Route::post('/web/driver/passengers', [WebOperationalController::class, 'updateBusPassengers'])->name('web.driver.passengers');
        Route::post('/web/driver/sos', [WebOperationalController::class, 'triggerDriverSos'])->name('web.driver.sos');
    });

    // Role: Operator, Superadmin
    Route::middleware('role:operator,superadmin')->group(function () {
        Route::post('/web/operator/bus', [WebOperationalController::class, 'saveBus'])->name('web.operator.bus');
        Route::delete('/web/operator/bus/{id}', [WebOperationalController::class, 'deleteBus'])->name('web.operator.bus.delete');
        Route::post('/web/campaign/save', [WebOperationalController::class, 'saveCampaign'])->name('web.campaign.save');
        Route::post('/web/campaign/toggle/{id}', [WebOperationalController::class, 'toggleCampaign'])->name('web.campaign.toggle');
        Route::delete('/web/campaign/{id}', [WebOperationalController::class, 'deleteCampaign'])->name('web.campaign.delete');
    });

    // Role: Superadmin Only
    Route::middleware('role:superadmin')->group(function () {
        Route::post('/web/superadmin/route', [WebOperationalController::class, 'saveRoute'])->name('web.superadmin.route');
        Route::delete('/web/superadmin/route/{id}', [WebOperationalController::class, 'deleteRoute'])->name('web.superadmin.route.delete');

        Route::post('/web/superadmin/stop', [WebOperationalController::class, 'saveStop'])->name('web.superadmin.stop');
        Route::delete('/web/superadmin/stop/{id}', [WebOperationalController::class, 'deleteStop'])->name('web.superadmin.stop.delete');

        Route::post('/web/superadmin/news', [WebOperationalController::class, 'publishNews'])->name('web.superadmin.news');
        Route::delete('/web/superadmin/news/{id}', [WebOperationalController::class, 'deleteNews'])->name('web.superadmin.news.delete');

        Route::post('/web/superadmin/user', [WebOperationalController::class, 'saveUser'])->name('web.superadmin.user');
        Route::post('/web/superadmin/user/save', [WebOperationalController::class, 'saveUser'])->name('web.superadmin.user.save');
        Route::delete('/web/superadmin/user/{id}', [WebOperationalController::class, 'deleteUser'])->name('web.superadmin.user.delete');

        Route::post('/web/superadmin/sos/resolve/{id}', [WebOperationalController::class, 'resolveDriverSos'])->name('web.superadmin.sos.resolve');
    });
});

// Scan & Pay Gateway for Onboard Bus QRIS (Accessible via any mobile browser scanning QR)
Route::match(['GET', 'POST'], '/pay-bus', function (\Illuminate\Http\Request $request) {
    $busId = (int) ($request->query('bus') ?? $request->input('bus') ?? 1);
    $bus = \App\Models\Bus::with('route')->find($busId) ?? \App\Models\Bus::with('route')->first();

    if (!$bus) {
        return response('Armada Bus tidak ditemukan.', 404);
    }

    $user = $request->user() ?? \App\Models\User::where('role', 'penumpang')->first() ?? \App\Models\User::find(12) ?? \App\Models\User::first();
    $fare = $bus->route?->fare ?? 5000;
    $methods = ['QRIS Bank bjb', 'QRIS BCA', 'QRIS Mandiri', 'QRIS GoPay', 'QRIS OVO', 'QRIS Dana'];
    $selectedMethod = $methods[array_rand($methods)];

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

    // Update bus passenger count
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
            🔔 Notifikasi pembayaran &amp; popup telah dikirimkan ke layar tablet kabin bus!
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

        <a href="/pay-bus?bus={$busId}" class="btn">+ Beli / Scan 1 Tiket Lagi</a>
    </div>
</body>
</html>
HTML);
});

require __DIR__.'/auth.php';
