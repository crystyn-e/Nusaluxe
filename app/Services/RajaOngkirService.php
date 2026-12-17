<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use UnexpectedValueException;

class RajaOngkirService
{
    /**
     * @return list<array<string, mixed>>
     */
    public function searchDomesticDestinations(string $search): array
    {
        $data = $this->request()
            ->get('destination/domestic-destination', [
                'search' => $search,
                'limit' => 10,
                'offset' => 0,
            ])
            ->throw()
            ->json('data');

        if (! is_array($data)) {
            throw new UnexpectedValueException('RajaOngkir mengembalikan daftar tujuan dengan format yang tidak valid.');
        }

        return array_values(array_map(fn (array $destination): array => [
            'id' => (string) ($destination['id'] ?? $destination['destination_id'] ?? ''),
            'province' => (string) ($destination['province_name'] ?? $destination['province'] ?? ''),
            'regency' => (string) ($destination['city_name'] ?? $destination['regency'] ?? ''),
            'district' => (string) ($destination['district_name'] ?? $destination['district'] ?? ''),
            'village' => (string) ($destination['subdistrict_name'] ?? $destination['village'] ?? ''),
            'postal_code' => (string) ($destination['zip_code'] ?? $destination['postal_code'] ?? ''),
            'label' => (string) ($destination['label'] ?? ''),
        ], array_filter($data, 'is_array')));
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function calculateDomesticCost(string $origin, string $destination, int $weight, string $courier): array
    {
        $data = $this->request()
            ->asForm()
            ->post('calculate/domestic-cost', [
                'origin' => $origin,
                'destination' => $destination,
                'weight' => $weight,
                'courier' => $courier,
            ])
            ->throw()
            ->json('data');

        if (! is_array($data)) {
            throw new UnexpectedValueException('RajaOngkir mengembalikan tarif dengan format yang tidak valid.');
        }

        return array_values(array_filter($data, 'is_array'));
    }

    private function request(): PendingRequest
    {
        return Http::baseUrl(rtrim((string) config('services.rajaongkir.base_url'), '/').'/')
            ->acceptJson()
            ->withHeaders(['key' => (string) config('services.rajaongkir.api_key')])
            ->timeout((int) config('services.rajaongkir.timeout', 10));
    }
}
