<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TransitRoute;
use Illuminate\Http\JsonResponse;

class RouteController extends Controller
{
    public function index(): JsonResponse
    {
        $routes = TransitRoute::withCount(['stops', 'buses'])
            ->with(['stops' => fn($q) => $q->orderBy('sequence_order'), 'buses'])
            ->where('is_active', true)
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $routes,
        ]);
    }

    public function show(string $code): JsonResponse
    {
        $route = TransitRoute::where('code', $code)
            ->with(['stops', 'buses'])
            ->first();

        if (!$route) {
            return response()->json([
                'status' => 'error',
                'message' => 'Rute transit tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $route,
        ]);
    }
}

