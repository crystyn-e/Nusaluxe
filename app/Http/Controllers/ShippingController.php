<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Services\RajaOngkirService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Validation\ValidationException;

class ShippingController extends Controller
{
    private const COURIERS = ['jne', 'jnt', 'pos', 'sicepat'];

    public function destinations(Request $request, RajaOngkirService $rajaOngkir): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['required', 'string', 'min:3', 'max:100'],
        ]);

        if (! config('services.rajaongkir.api_key')) {
            return response()->json([
                'message' => 'Tambahkan RAJAONGKIR_API_KEY ke file .env untuk mencari alamat.',
            ], 503);
        }

        $destinations = $rajaOngkir->searchDomesticDestinations($validated['search']);

        return response()->json([
            'data' => array_values(array_filter($destinations, fn (array $destination): bool => $destination['id'] !== '')),
        ]);
    }

    public function rates(Request $request, RajaOngkirService $rajaOngkir): JsonResponse
    {
        $validated = $request->validate([
            'cart_ids' => ['required', 'array', 'min:1'],
            'cart_ids.*' => ['required', 'integer', 'distinct'],
            'destination_id' => ['required', 'string', 'max:40'],
        ]);

        if (! config('services.rajaongkir.api_key')) {
            return response()->json([
                'message' => 'Tambahkan RAJAONGKIR_API_KEY ke file .env untuk menghitung ongkir aktual.',
            ], 503);
        }

        $cartItems = Cart::with(['product.shop'])
            ->whereBelongsTo($request->user())
            ->whereIn('id', $validated['cart_ids'])
            ->get();

        if ($cartItems->count() !== count($validated['cart_ids'])) {
            throw ValidationException::withMessages([
                'cart_ids' => 'Keranjang berubah. Muat ulang halaman sebelum menghitung ongkir.',
            ]);
        }

        foreach ($cartItems as $item) {
            if (
                ! $item->product
                || ! $item->product->is_active
                || ! $item->product->shop?->is_verified
                || $item->product->shop?->status !== 'approved'
            ) {
                throw ValidationException::withMessages([
                    'cart_ids' => 'Produk atau butik di keranjang tidak lagi tersedia.',
                ]);
            }
        }

        $shopPackages = $cartItems->groupBy('product.shop_id');
        $rates = [];

        foreach (self::COURIERS as $courier) {
            $shopShipping = [];

            foreach ($shopPackages as $shopId => $items) {
                $shop = $items->first()->product->shop;
                $origin = (string) $shop->city_id;

                if ($origin === '') {
                    throw ValidationException::withMessages([
                        'cart_ids' => "Alamat asal butik {$shop->name} belum dikaitkan dengan ID lokasi RajaOngkir.",
                    ]);
                }

                $weight = (int) $items->sum(
                    fn (Cart $item): int => (max(0, (int) $item->product->weight) ?: 1000) * (int) $item->quantity
                );

                $services = $rajaOngkir->calculateDomesticCost(
                    $origin,
                    $validated['destination_id'],
                    $weight,
                    $courier,
                );

                $cheapest = collect($services)
                    ->map(fn (array $service): array => [
                        'cost' => (int) ($service['cost'] ?? $service['value'] ?? 0),
                    ])
                    ->filter(fn (array $service): bool => $service['cost'] > 0)
                    ->sortBy('cost')
                    ->first();

                if ($cheapest === null) {
                    $shopShipping = [];
                    break;
                }

                $shopShipping[(string) $shopId] = $cheapest['cost'];
            }

            if (count($shopShipping) !== $shopPackages->count()) {
                continue;
            }

            $quote = [
                'user_id' => $request->user()->id,
                'cart_ids' => collect($validated['cart_ids'])->map(fn ($id): int => (int) $id)->sort()->values()->all(),
                'destination_id' => $validated['destination_id'],
                'courier_code' => $courier,
                'courier_name' => strtoupper($courier).' · layanan termurah per butik',
                'shop_shipping' => $shopShipping,
                'cart_signature' => $cartItems
                    ->mapWithKeys(fn (Cart $item): array => [
                        (string) $item->id => [
                            'product_id' => (int) $item->product_id,
                            'quantity' => (int) $item->quantity,
                            'shop_id' => (int) $item->product->shop_id,
                            'weight' => (int) $item->product->weight,
                        ],
                    ])
                    ->sortKeys()
                    ->all(),
            ];

            $rates[] = [
                'courier_code' => $courier,
                'courier_name' => $quote['courier_name'],
                'cost' => array_sum($shopShipping),
                'quote_token' => Crypt::encryptString(json_encode($quote, JSON_THROW_ON_ERROR)),
            ];
        }

        if ($rates === []) {
            throw ValidationException::withMessages([
                'destination_id' => 'Tidak ada layanan kurir yang tersedia untuk alamat ini.',
            ]);
        }

        return response()->json([
            'data' => collect($rates)->sortBy('cost')->values()->all(),
        ]);
    }
}
