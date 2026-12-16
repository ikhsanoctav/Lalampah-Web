<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_screen_can_be_rendered(): void
    {
        $response = $this->get('/login');

        $response->assertStatus(200);
    }

    public function test_users_can_authenticate_using_the_login_screen(): void
    {
        $user = User::factory()->create();

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));
    }

    public function test_users_can_not_authenticate_with_invalid_password(): void
    {
        $user = User::factory()->create();

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ]);

        $this->assertGuest();
    }

    public function test_driver_can_authenticate_and_access_dashboard(): void
    {
        $this->seed(\Database\Seeders\DatabaseSeeder::class);

        $response = $this->post('/login', [
            'email' => 'driver.hendra@lalampah.id',
            'password' => 'Lalampah123!',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));

        $dashboardResponse = $this->get('/dashboard');
        $dashboardResponse->assertStatus(200);
    }

    public function test_passenger_count_recorded_from_transactions(): void
    {
        $this->seed(\Database\Seeders\DatabaseSeeder::class);

        $driver = User::where('role', 'pengemudi')->first();
        $bus = \App\Models\Bus::first();
        $initialCount = $bus->current_passengers;

        // Simulasikan transaksi Tap E-Money naik bus
        $response = $this->actingAs($driver)->post('/web/driver/passengers', [
            'bus_id' => $bus->id,
            'delta' => 1,
            'payment_method' => 'E-Money (Tap on Bus)',
        ]);

        $response->assertSessionHas('flash_message');
        $bus->refresh();
        $this->assertEquals($initialCount + 1, $bus->current_passengers);

        // Verifikasi transaksi tercatat di database digital_tickets
        $this->assertDatabaseHas('digital_tickets', [
            'bus_id' => $bus->id,
            'payment_method' => 'E-Money (Tap on Bus)',
        ]);
    }

    public function test_live_telemetry_ajax_endpoint_returns_realtime_json(): void
    {
        $this->seed(\Database\Seeders\DatabaseSeeder::class);

        $driver = User::where('role', 'pengemudi')->first();

        $response = $this->actingAs($driver)->getJson('/web/telemetry/live');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'timestamp',
                'server_time',
                'buses',
                'stats' => [
                    'totalPassengers',
                    'currentOnboardPassengers',
                    'occupancyRate',
                    'transactionBreakdown' => [
                        'emoney',
                        'qris',
                        'app',
                        'other',
                        'total',
                    ],
                ],
                'latestTickets',
            ]);
    }

    public function test_users_can_logout(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/logout');

        $this->assertGuest();
        $response->assertRedirect('/');
    }
}
