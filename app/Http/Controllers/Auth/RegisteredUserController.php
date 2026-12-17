<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    public function create(Request $request): Response
    {
        $requestedRole = $request->query('role');
        $defaultRole = in_array($requestedRole, ['buyer', 'seller'], true) ? $requestedRole : 'buyer';

        return Inertia::render('Auth/Register', [
            'defaultRole' => $defaultRole,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'role' => ['required', Rule::in(['buyer', 'seller'])],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:' . User::class],
            'phone' => ['required', 'string', 'max:25'],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],

            // Hanya Nama Brand/Atelier & Kota saja jika membuka toko
            'shop_name' => ['required_if:role,seller', 'nullable', 'string', 'max:120'],
            'city_name' => ['required_if:role,seller', 'nullable', 'string', 'max:100'],
        ], [
            'role.in' => 'Peran akun tidak valid.',
            'shop_name.required_if' => 'Nama Brand / Atelier wajib diisi.',
            'city_name.required_if' => 'Kota domisili wajib diisi.',
        ]);

        $user = DB::transaction(function () use ($validated) {
            $newUser = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'] ?? null,
                'role' => $validated['role'],
                'password' => Hash::make($validated['password']),
            ]);

            if ($validated['role'] === 'seller') {
                $baseSlug = Str::slug($validated['shop_name']);
                $uniqueSlug = $baseSlug . '-' . Str::lower(Str::random(5));

                Shop::create([
                    'user_id' => $newUser->id,
                    'name' => $validated['shop_name'],
                    'slug' => $uniqueSlug,
                    'specialty' => 'atelier', // Fleksibel mencakup desain & jahit sekaligus
                    'city_name' => $validated['city_name'],
                    'description' => 'Atelier baru yang sedang menunggu proses kurasi dan verifikasi Nusaluxe.',
                    'is_verified' => false,
                ]);
            }

            return $newUser;
        });

        event(new Registered($user));

        Auth::login($user);

        return redirect(route('dashboard', absolute: false));
    }
}
