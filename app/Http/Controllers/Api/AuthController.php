<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => ['required', 'string', 'min:6'],
            'phone' => 'nullable|string|max:20',
            'birth_place' => 'nullable|string|max:100',
            'birth_date' => 'nullable|string|max:50',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => strtolower(trim($validated['email'])),
            'username' => explode('@', strtolower(trim($validated['email'])))[0],
            'password' => Hash::make($validated['password']),
            'phone' => $validated['phone'] ?? null,
            'birth_place' => $validated['birth_place'] ?? null,
            'birth_date' => $validated['birth_date'] ?? null,
            'role' => 'penumpang',
            'main_region' => 'Kota Bandung',
        ]);

        $token = $user->createToken('lalampah_android_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Pendaftaran akun berhasil',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'nip' => $user->nip,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'main_region' => $user->main_region,
                'birth_date' => $user->birth_date,
                'birth_place' => $user->birth_place,
                'avatar_url' => $user->avatar_url,
            ]
        ], 201);
    }

    public function googleLogin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'name' => 'nullable|string|max:255',
            'avatar_url' => 'nullable|string',
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::where('email', $email)->first();

        if (!$user) {
            $userPart = explode('@', $email)[0];
            $generatedName = !empty($validated['name']) 
                ? $validated['name'] 
                : ucwords(str_replace(['.', '_', '-'], ' ', $userPart));

            $user = User::create([
                'name' => $generatedName,
                'email' => $email,
                'username' => $userPart,
                'password' => Hash::make(Str::random(32)),
                'role' => 'penumpang',
                'passenger_category' => 'Umum',
                'main_region' => 'Kota Bandung',
                'avatar_url' => $validated['avatar_url'] ?? null,
            ]);
        } else {
            if (!empty($validated['name']) && (empty($user->name) || $user->name === 'Penumpang Umum' || $user->name === 'Pengguna Google')) {
                $user->update(['name' => $validated['name']]);
            }
            if (!empty($validated['avatar_url']) && empty($user->avatar_url)) {
                $user->update(['avatar_url' => $validated['avatar_url']]);
            }
        }

        $token = $user->createToken('lalampah_android_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Autentikasi Akun Google Berhasil',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'nip' => $user->nip,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'passenger_category' => $user->passenger_category ?? 'Umum',
                'main_region' => $user->main_region,
                'birth_date' => $user->birth_date,
                'birth_place' => $user->birth_place,
                'avatar_url' => $user->avatar_url,
            ]
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'nullable|string',
            'nip' => 'nullable|string',
            'user_id' => 'nullable|string',
            'userid' => 'nullable|string',
            'identifier' => 'nullable|string',
            'password' => 'nullable|string',
            'pin' => 'nullable|string',
        ]);

        $identifier = $request->input('nip')
            ?? $request->input('user_id')
            ?? $request->input('userid')
            ?? $request->input('identifier')
            ?? $request->input('email')
            ?? $request->input('username');

        $secret = $request->input('password') ?? $request->input('pin');

        if (!$identifier) {
            return response()->json([
                'status' => 'error',
                'message' => 'User ID, NIP, atau Email wajib diisi.',
            ], 422);
        }

        if (!$secret) {
            return response()->json([
                'status' => 'error',
                'message' => 'Kata sandi atau PIN Head Unit wajib diisi.',
            ], 422);
        }

        // Support lookup by NIP, User ID (numeric), Email, or Username
        $user = User::where(function ($q) use ($identifier) {
            $q->where('email', strtolower(trim($identifier)))
              ->orWhere('nip', strtoupper(trim($identifier)))
              ->orWhere('username', trim($identifier));

            if (is_numeric($identifier)) {
                $q->orWhere('id', (int) $identifier);
            }
        })->first();

        // Validasi kecocokan password hash ATAU headunit_pin
        $passwordMatched = $user && Hash::check($secret, $user->password);
        $pinMatched = $user && !$passwordMatched && !empty($user->headunit_pin) && (
            hash_equals((string) $user->headunit_pin, (string) $secret)
            || Hash::check($secret, $user->headunit_pin)
        );

        if (!$user || (!$passwordMatched && !$pinMatched)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Kredensial (User ID / NIP / Email) atau PIN / kata sandi tidak cocok.',
            ], 401);
        }

        // Upgrade hash lama (mis. bcrypt) ke algoritma aktif (argon2id) secara otomatis saat login
        if ($passwordMatched && Hash::needsRehash($user->password)) {
            $user->forceFill(['password' => Hash::make($secret)])->save();
        }

        $token = $user->createToken('lalampah_android_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Autentikasi berhasil',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'nip' => $user->nip,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'main_region' => $user->main_region,
                'birth_date' => $user->birth_date,
                'birth_place' => $user->birth_place,
                'avatar_url' => $user->avatar_url,
            ]
        ]);
    }

    public function profile(Request $request): JsonResponse
    {
        $user = $request->user();
        return response()->json([
            'status' => 'success',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'nip' => $user->nip,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'main_region' => $user->main_region,
                'birth_date' => $user->birth_date,
                'birth_place' => $user->birth_place,
                'avatar_url' => $user->avatar_url,
            ],
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:100',
            'username' => 'nullable|string|max:50',
            'phone' => 'nullable|string|max:30',
            'birth_date' => 'nullable|string|max:50',
            'birth_place' => 'nullable|string|max:100',
            'main_region' => 'nullable|string|max:100',
            'avatar_url' => 'nullable|string',
        ]);

        $user->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Profil berhasil diperbarui di server',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'nip' => $user->nip,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'main_region' => $user->main_region,
                'birth_date' => $user->birth_date,
                'birth_place' => $user->birth_place,
                'avatar_url' => $user->avatar_url,
            ]
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|string|email',
            'birth_place' => 'nullable|string|max:100',
            'birth_date' => 'nullable|string|max:50',
            'new_password' => 'required|string|min:6',
        ]);

        $user = User::where('email', strtolower(trim($validated['email'])))->first();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Email tidak terdaftar di sistem Lalampah.',
            ], 404);
        }

        if (!empty($user->birth_place) && !empty($validated['birth_place'])) {
            if (strtolower(trim($user->birth_place)) !== strtolower(trim($validated['birth_place']))) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Tempat lahir tidak sesuai dengan data akun terdaftar.',
                ], 422);
            }
        }

        if (!empty($user->birth_date) && !empty($validated['birth_date'])) {
            if (trim($user->birth_date) !== trim($validated['birth_date'])) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Tanggal lahir tidak sesuai dengan data akun terdaftar.',
                ], 422);
            }
        }

        $updates = ['password' => Hash::make($validated['new_password'])];
        if (empty($user->birth_place) && !empty($validated['birth_place'])) {
            $updates['birth_place'] = trim($validated['birth_place']);
        }
        if (empty($user->birth_date) && !empty($validated['birth_date'])) {
            $updates['birth_date'] = trim($validated['birth_date']);
        }
        $user->update($updates);

        return response()->json([
            'status' => 'success',
            'message' => 'Kata sandi berhasil diperbarui di server.',
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Sesi login berhasil diakhiri',
        ]);
    }
}

