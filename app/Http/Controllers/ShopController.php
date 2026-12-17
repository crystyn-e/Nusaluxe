<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ShopController extends Controller
{
    public function edit(Request $request): Response
    {
        return Inertia::render('Seller/Shop/Profile', [
            'shop' => $request->user()->shop()->firstOrFail(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'city_id' => ['required', 'string', 'max:40'],
            'city_name' => ['required', 'string', 'max:100'],
        ]);

        $request->user()->shop()->firstOrFail()->update($validated);

        return redirect()->route('seller.center')
            ->with('success', 'Lokasi asal pengiriman butik berhasil diperbarui.');
    }

    public function create(Request $request): Response
    {
        $user = $request->user();

        abort_unless($user->role === 'buyer' && ! $user->shop()->exists(), 403);

        return Inertia::render('Seller/Shop/Create');
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless(
            $request->user()->role === 'buyer'
                && ! $request->user()->shop()->exists(),
            403,
        );

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'specialty' => ['required', Rule::in(['designer', 'tailor', 'ethnic_artisan'])],
            'city_id' => ['required', 'string', 'max:40'],
            'city_name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:1000'],
            'portfolio_url' => ['nullable', 'url', 'max:255'],
        ], [
            'name.required' => 'Nama butik wajib diisi.',
            'specialty.in' => 'Pilih jenis butik yang tersedia.',
            'city_name.required' => 'Kota domisili wajib diisi.',
            'portfolio_url.url' => 'Tautan portofolio harus berupa URL yang valid.',
        ]);

        DB::transaction(function () use ($request, $validated): void {
            $user = User::query()
                ->lockForUpdate()
                ->findOrFail($request->user()->id);

            abort_unless($user->role === 'buyer' && ! $user->shop()->exists(), 403);

            $user->shop()->create([
                'name' => $validated['name'],
                'slug' => Str::slug($validated['name']).'-'.Str::lower(Str::random(6)),
                'specialty' => $validated['specialty'],
                'city_id' => $validated['city_id'],
                'city_name' => $validated['city_name'],
                'description' => $validated['description'] ?? null,
                'portfolio_url' => $validated['portfolio_url'] ?? null,
                'status' => 'pending',
                'is_verified' => false,
            ]);

            $user->update(['role' => 'seller']);
        });

        return redirect()->route('home')->with(
            'success',
            'Pengajuan butik berhasil dikirim. Butik akan tampil setelah disetujui kurator Nusaluxe.',
        );
    }
}
