<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserRole
{
    /**
     * Memastikan pengguna memiliki salah satu dari peran (roles) yang diizinkan
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (!$user) {
            if ($request->expectsJson()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthenticated.'
                ], 401);
            }
            return redirect()->route('login');
        }

        // Superadmin memiliki akses universal ke seluruh fungsi operasional
        if ($user->role === 'superadmin') {
            return $next($request);
        }

        // Cek apakah role pengguna cocok dengan daftar role yang diizinkan
        if (in_array($user->role, $roles, true)) {
            return $next($request);
        }

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Forbidden: Anda tidak memiliki hak akses untuk tindakan ini.'
            ], 403);
        }

        abort(403, 'Anda tidak memiliki hak akses (role) untuk mengakses fitur operasional ini.');
    }
}
