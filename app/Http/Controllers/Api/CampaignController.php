<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CampaignBanner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CampaignController extends Controller
{
    /**
     * Mengambil seluruh daftar kampanye banner aktif untuk carousel
     */
    public function index(Request $request): JsonResponse
    {
        $placement = $request->query('placement', 'routes_screen');

        $campaigns = CampaignBanner::where('placement', $placement)
            ->where('is_active', true)
            ->latest()
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $campaigns,
            'items' => $campaigns,
        ]);
    }

    /**
     * Mengambil kampanye banner aktif untuk aplikasi Android (Mendukung backward-compatibility single item & carousel array)
     */
    public function active(Request $request): JsonResponse
    {
        $placement = $request->query('placement', 'routes_screen');

        $campaigns = CampaignBanner::where('placement', $placement)
            ->where('is_active', true)
            ->latest()
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $campaigns->first(), // Menjaga kompatibilitas objek tunggal Retrofit lama
            'items' => $campaigns,         // List seluruh banner aktif untuk sinkronisasi carousel
            'count' => $campaigns->count(),
        ]);
    }
}
