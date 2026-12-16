<?php

namespace Database\Seeders;

use App\Models\Bus;
use App\Models\BusStop;
use App\Models\DigitalTicket;
use App\Models\NewsArticle;
use App\Models\TransitRoute;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Akun Multi-Role Bawaan (Kata sandi dapat dikonfigurasi via environment untuk keamanan produksi)
        $defaultPassword = env('SEEDER_DEFAULT_PASSWORD', 'Lalampah123!');
        $adminPassword = env('SEEDER_ADMIN_PASSWORD', $defaultPassword);

        $admin = User::firstOrCreate(
            ['email' => 'admin@lalampah.bandung.go.id'],
            [
                'name' => 'Admin Dishub Bandung',
                'nip' => '197508151998031002',
                'phone' => '+62 821 1122 3344',
                'role' => 'superadmin',
                'main_region' => 'Kota Bandung',
                'password' => Hash::make($adminPassword),
            ]
        );

        $operator = User::firstOrCreate(
            ['email' => 'operator@damri.co.id'],
            [
                'name' => 'Operator DAMRI Bandung',
                'nip' => 'OPR-3273-001',
                'phone' => '+62 813 4455 6677',
                'role' => 'operator',
                'main_region' => 'Bandung Raya',
                'password' => Hash::make($defaultPassword),
            ]
        );

        $petugas = User::firstOrCreate(
            ['email' => 'petugas.alunalun@lalampah.id'],
            [
                'name' => 'Petugas Halte Alun-Alun',
                'nip' => 'PTG-3273-001',
                'phone' => '+62 856 7788 9900',
                'role' => 'petugas',
                'main_region' => 'Halte Alun-Alun Bandung',
                'password' => Hash::make($defaultPassword),
            ]
        );

        $pengemudi = User::firstOrCreate(
            ['email' => 'driver.hendra@lalampah.id'],
            [
                'name' => 'Hendra Gunawan',
                'nip' => 'DRV-3273-001',
                'headunit_pin' => '123456',
                'phone' => '+62 878 9900 1122',
                'role' => 'pengemudi',
                'main_region' => 'TMB Koridor 2 (Cicaheum - Cibeureum)',
                'password' => Hash::make($defaultPassword),
            ]
        );

        $driverBudi = User::firstOrCreate(
            ['email' => 'driver.budi@lalampah.id'],
            [
                'name' => 'BUDI SANDRA',
                'nip' => 'DRV-3273-002',
                'headunit_pin' => '123456',
                'phone' => '+62 878 1122 3344',
                'role' => 'pengemudi',
                'main_region' => 'TMB Koridor 1 (Cibiru - Elang)',
                'password' => Hash::make($defaultPassword),
            ]
        );

        $driverDadang = User::firstOrCreate(
            ['email' => 'driver.dadang@lalampah.id'],
            [
                'name' => 'Dadang Suherman',
                'nip' => 'DRV-3273-003',
                'headunit_pin' => '123456',
                'phone' => '+62 878 2233 4455',
                'role' => 'pengemudi',
                'main_region' => 'TMP Koridor 4D (Leuwipanjang - Dago)',
                'password' => Hash::make($defaultPassword),
            ]
        );

        $driverWahyudi = User::firstOrCreate(
            ['email' => 'driver.wahyudi@lalampah.id'],
            [
                'name' => 'Dadang Wahyudi',
                'nip' => 'DRV-3273-004',
                'headunit_pin' => '123456',
                'phone' => '+62 878 3344 5566',
                'role' => 'pengemudi',
                'main_region' => 'TMB Koridor 1 (Cibiru - Elang)',
                'password' => Hash::make($defaultPassword),
            ]
        );

        $driverAgus = User::firstOrCreate(
            ['email' => 'driver.agus@lalampah.id'],
            [
                'name' => 'Agus Mulyana',
                'nip' => 'DRV-3273-005',
                'headunit_pin' => '123456',
                'phone' => '+62 878 4455 6677',
                'role' => 'pengemudi',
                'main_region' => 'TMP Koridor 2D (IKEA KBP - Alun-Alun)',
                'password' => Hash::make($defaultPassword),
            ]
        );

        $driverUjang = User::firstOrCreate(
            ['email' => 'driver.ujang@lalampah.id'],
            [
                'name' => 'Ujang Sutisna',
                'nip' => 'DRV-3273-006',
                'headunit_pin' => '123456',
                'phone' => '+62 878 5566 7788',
                'role' => 'pengemudi',
                'main_region' => 'TMB Koridor 5 (Antapani - Stasiun Hall)',
                'password' => Hash::make($defaultPassword),
            ]
        );

        $penumpang = User::firstOrCreate(
            ['email' => 'ikhsanocta12@gmail.com'],
            [
                'name' => 'Ikhsan Octa',
                'phone' => '+62 812 3456 7890',
                'role' => 'penumpang',
                'main_region' => 'Kota Bandung',
                'password' => Hash::make($defaultPassword),
            ]
        );

        // 2. Data Master Koridor Rute
        $rute1 = TransitRoute::firstOrCreate(
            ['code' => 'TMB-01'],
            [
                'name' => 'Koridor 1 (Cibiru - Elang)',
                'origin' => 'Terminal Cibiru',
                'destination' => 'Terminal Elang',
                'fare' => 5000,
                'color_hex' => '#1EA75A',
                'operating_hours' => '05:30 - 21:00 WIB',
                'service_type' => 'Trans Metro Bandung',
                'is_active' => true,
            ]
        );

        $rute2 = TransitRoute::firstOrCreate(
            ['code' => 'TMP-04D'],
            [
                'name' => 'Koridor 4 (Leuwipanjang - Dago)',
                'origin' => 'Terminal Leuwipanjang',
                'destination' => 'Dago Atas',
                'fare' => 4900,
                'color_hex' => '#0C4A9E',
                'operating_hours' => '05:00 - 21:30 WIB',
                'service_type' => 'Trans Metro Pasundan',
                'is_active' => true,
            ]
        );

        $rute3 = TransitRoute::firstOrCreate(
            ['code' => 'TMB-02'],
            [
                'name' => 'Koridor 2 (Cicaheum - Cibeureum)',
                'origin' => 'Terminal Cicaheum',
                'destination' => 'Cibeureum',
                'fare' => 5000,
                'color_hex' => '#059669',
                'operating_hours' => '05:30 - 20:30 WIB',
                'service_type' => 'Trans Metro Bandung',
                'is_active' => true,
            ]
        );

        $rute4 = TransitRoute::firstOrCreate(
            ['code' => 'TMP-02D'],
            [
                'name' => 'Koridor 2 (Kota Baru Parahyangan - Alun-Alun)',
                'origin' => 'IKEA KBP',
                'destination' => 'Alun-Alun Bandung',
                'fare' => 4900,
                'color_hex' => '#2563EB',
                'operating_hours' => '05:00 - 21:00 WIB',
                'service_type' => 'Trans Metro Pasundan',
                'is_active' => true,
            ]
        );

        $rute5 = TransitRoute::firstOrCreate(
            ['code' => 'TMB-05'],
            [
                'name' => 'Koridor 5 (Antapani - Stasiun Hall)',
                'origin' => 'Terminal Antapani',
                'destination' => 'Stasiun Hall Bandung',
                'fare' => 5000,
                'color_hex' => '#F59E0B',
                'operating_hours' => '06:00 - 20:00 WIB',
                'service_type' => 'Trans Metro Bandung',
                'is_active' => true,
            ]
        );

        // 3. Halte Bus
        $stops1 = [
            ['name' => 'Halte Cibiru', 'lat' => -6.926123, 'lng' => 107.715345, 'order' => 1],
            ['name' => 'Halte UIN Sunan Gunung Djati', 'lat' => -6.931234, 'lng' => 107.698123, 'order' => 2],
            ['name' => 'Halte Cicaheum', 'lat' => -6.903120, 'lng' => 107.656789, 'order' => 3],
            ['name' => 'Halte Alun-Alun Bandung', 'lat' => -6.921865, 'lng' => 107.606978, 'order' => 4],
            ['name' => 'Halte Terminal Elang', 'lat' => -6.914567, 'lng' => 107.568912, 'order' => 5],
        ];

        foreach ($stops1 as $st) {
            BusStop::firstOrCreate(
                ['transit_route_id' => $rute1->id, 'name' => $st['name']],
                ['latitude' => $st['lat'], 'longitude' => $st['lng'], 'sequence_order' => $st['order'], 'has_shelter' => true]
            );
        }

        $stops2 = [
            ['name' => 'Halte Terminal Leuwipanjang', 'lat' => -6.946321, 'lng' => 107.594231, 'order' => 1],
            ['name' => 'Halte RS Immanuel', 'lat' => -6.937812, 'lng' => 107.599124, 'order' => 2],
            ['name' => 'Halte Balai Kota Bandung', 'lat' => -6.911456, 'lng' => 107.609876, 'order' => 3],
            ['name' => 'Halte ITB Ganesha', 'lat' => -6.891234, 'lng' => 107.610543, 'order' => 4],
            ['name' => 'Halte Simpang Dago', 'lat' => -6.884567, 'lng' => 107.614890, 'order' => 5],
            ['name' => 'Halte Dago Atas', 'lat' => -6.866700, 'lng' => 107.621400, 'order' => 6],
        ];

        foreach ($stops2 as $st) {
            BusStop::firstOrCreate(
                ['transit_route_id' => $rute2->id, 'name' => $st['name']],
                ['latitude' => $st['lat'], 'longitude' => $st['lng'], 'sequence_order' => $st['order'], 'has_shelter' => true]
            );
        }

        $stops3 = [
            ['name' => 'Halte Terminal Cicaheum', 'lat' => -6.903120, 'lng' => 107.656789, 'order' => 1],
            ['name' => 'Halte Kiara Artha Park', 'lat' => -6.914200, 'lng' => 107.641500, 'order' => 2],
            ['name' => 'Halte Simpang Lima Asia Afrika', 'lat' => -6.922100, 'lng' => 107.617800, 'order' => 3],
            ['name' => 'Halte Alun-Alun Bandung', 'lat' => -6.921865, 'lng' => 107.606978, 'order' => 4],
            ['name' => 'Halte Sudirman Jamika', 'lat' => -6.920800, 'lng' => 107.585600, 'order' => 5],
            ['name' => 'Halte Cibeureum', 'lat' => -6.921980, 'lng' => 107.565120, 'order' => 6],
        ];

        foreach ($stops3 as $st) {
            BusStop::firstOrCreate(
                ['transit_route_id' => $rute3->id, 'name' => $st['name']],
                ['latitude' => $st['lat'], 'longitude' => $st['lng'], 'sequence_order' => $st['order'], 'has_shelter' => true]
            );
        }

        $stops4 = [
            ['name' => 'Halte IKEA KBP', 'lat' => -6.858000, 'lng' => 107.491000, 'order' => 1],
            ['name' => 'Halte Alun-Alun Cimahi', 'lat' => -6.872500, 'lng' => 107.542300, 'order' => 2],
            ['name' => 'Halte Cibeureum', 'lat' => -6.921980, 'lng' => 107.565120, 'order' => 3],
            ['name' => 'Halte Kebon Jati', 'lat' => -6.915200, 'lng' => 107.601500, 'order' => 4],
            ['name' => 'Halte Alun-Alun Bandung', 'lat' => -6.921865, 'lng' => 107.606978, 'order' => 5],
        ];

        foreach ($stops4 as $st) {
            BusStop::firstOrCreate(
                ['transit_route_id' => $rute4->id, 'name' => $st['name']],
                ['latitude' => $st['lat'], 'longitude' => $st['lng'], 'sequence_order' => $st['order'], 'has_shelter' => true]
            );
        }

        $stops5 = [
            ['name' => 'Halte Terminal Antapani', 'lat' => -6.914000, 'lng' => 107.662000, 'order' => 1],
            ['name' => 'Halte Jakarta BTM', 'lat' => -6.915500, 'lng' => 107.643000, 'order' => 2],
            ['name' => 'Halte Supratman Riau', 'lat' => -6.909800, 'lng' => 107.628900, 'order' => 3],
            ['name' => 'Halte Balai Kota Bandung', 'lat' => -6.911456, 'lng' => 107.609876, 'order' => 4],
            ['name' => 'Halte Stasiun Hall Bandung', 'lat' => -6.914700, 'lng' => 107.602500, 'order' => 5],
        ];

        foreach ($stops5 as $st) {
            BusStop::firstOrCreate(
                ['transit_route_id' => $rute5->id, 'name' => $st['name']],
                ['latitude' => $st['lat'], 'longitude' => $st['lng'], 'sequence_order' => $st['order'], 'has_shelter' => true]
            );
        }

        // 4. Data Bus Aktif dengan Penugasan Supir & Pelat Nomor Unik
        // Muatan penumpang awal dimulai dari 0 (sistem bersih tanpa dummy data transaksi)
        $busesData = [
            [
                'plate_number' => 'D 7812 AB',
                'transit_route_id' => $rute1->id,
                'operator_name' => 'DAMRI Bandung',
                'driver_name' => $driverBudi->name,
                'driver_id' => $driverBudi->id,
                'status' => 'active',
                'current_lat' => -6.921865,
                'current_lng' => 107.606978,
                'capacity' => 40,
                'current_passengers' => 0,
            ],
            [
                'plate_number' => 'D 7922 AA',
                'transit_route_id' => $rute2->id,
                'operator_name' => 'TMB Operator',
                'driver_name' => $driverDadang->name,
                'driver_id' => $driverDadang->id,
                'status' => 'active',
                'current_lat' => -6.905123,
                'current_lng' => 107.618456,
                'capacity' => 45,
                'current_passengers' => 0,
            ],
            [
                'plate_number' => 'D 7101 AB',
                'transit_route_id' => $rute1->id,
                'operator_name' => 'DAMRI Bandung',
                'driver_name' => $driverWahyudi->name,
                'driver_id' => $driverWahyudi->id,
                'status' => 'active',
                'current_lat' => -6.914567,
                'current_lng' => 107.568912,
                'capacity' => 40,
                'current_passengers' => 0,
            ],
            [
                'plate_number' => 'D 7202 BB',
                'transit_route_id' => $rute3->id,
                'operator_name' => 'TMB Operator',
                'driver_name' => $pengemudi->name,
                'driver_id' => $pengemudi->id,
                'status' => 'active',
                'current_lat' => -6.903120,
                'current_lng' => 107.656789,
                'capacity' => 45,
                'current_passengers' => 0,
            ],
            [
                'plate_number' => 'D 7303 CB',
                'transit_route_id' => $rute4->id,
                'operator_name' => 'Trans Metro Pasundan',
                'driver_name' => $driverAgus->name,
                'driver_id' => $driverAgus->id,
                'status' => 'idle',
                'current_lat' => -6.871234,
                'current_lng' => 107.498765,
                'capacity' => 40,
                'current_passengers' => 0,
            ],
            [
                'plate_number' => 'D 7404 DB',
                'transit_route_id' => $rute5->id,
                'operator_name' => 'DAMRI Bandung',
                'driver_name' => $driverUjang->name,
                'driver_id' => $driverUjang->id,
                'status' => 'maintenance',
                'current_lat' => -6.918765,
                'current_lng' => 107.634567,
                'capacity' => 40,
                'current_passengers' => 0,
            ],
        ];

        foreach ($busesData as $bus) {
            Bus::updateOrCreate(
                ['plate_number' => $bus['plate_number']],
                $bus
            );
        }

        // 5. Transaksi Tiket (Dimulai dari 0 transaksi agar sistem bersih tanpa dummy data)
        // Transaksi baru akan masuk riil saat penumpang melakukan tap-in kartu atau scan QRIS barcode.

        // 6. Berita & Informasi Dishub
        NewsArticle::firstOrCreate(
            ['title' => 'Integrasi Tarif Tiket QRIS Lalampah Resmi Diluncurkan'],
            [
                'category' => 'TARIF & PEMBAYARAN',
                'author' => 'Dishub Kota Bandung',
                'read_time' => '3 Menit',
                'summary' => 'Kini seluruh koridor TMB dan TMP dapat diakses dengan satu kali scan QRIS melalui aplikasi Lalampah.',
                'content' => 'Pemerintah Kota Bandung melalui Dinas Perhubungan secara resmi memberlakukan tiket digital terpadu satu pintu untuk seluruh moda transportasi darat.',
                'image_url' => '/images/news_tarif_integrasi.jpg',
                'is_published' => true,
            ]
        );

        NewsArticle::firstOrCreate(
            ['title' => 'Penyesuaian Jadwal & Frekuensi Bus Trans Metro Bandung'],
            [
                'category' => 'JADWAL OPERASIONAL',
                'author' => 'DAMRI Cabang Bandung',
                'read_time' => '2 Menit',
                'summary' => 'Waktu tunggu (headway) armada dipercepat menjadi 8 menit pada jam sibuk pagi dan sore hari.',
                'content' => 'Guna mengantisipasi lonjakan penumpang di koridor Cibiru - Elang, DAMRI menambah 4 unit armada bus.',
                'image_url' => '/images/news_jadwal_brt.jpg',
                'is_published' => true,
            ]
        );

        NewsArticle::firstOrCreate(
            ['title' => 'Uji Coba Bus Listrik Ramah Lingkungan Koridor 5'],
            [
                'category' => 'TRANSIT HIJAU',
                'author' => 'Pemerintah Kota Bandung',
                'read_time' => '4 Menit',
                'summary' => 'Pemkot Bandung mulai mengoperasikan armada bus listrik beremisi nol untuk rute Antapani - Stasiun Hall.',
                'content' => 'Langkah nyata Bandung menuju kota hijau dengan transportasi massal ramah lingkungan.',
                'image_url' => '/images/news_brt_koridor5.jpg',
                'is_published' => true,
            ]
        );
    }
}
