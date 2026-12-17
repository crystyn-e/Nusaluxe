<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Product extends Model
{
    protected $fillable = [
        'shop_id',
        'category_id',
        'name',
        'slug',
        'category',
        'material',
        'occasion',
        'is_custom_tailor',
        'estimated_days',
        'weight',
        'description',
        'image_path',
        'images',
        'is_active',
    ];

    protected $appends = ['image_url', 'price', 'gallery'];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'images' => 'array',
        ];
    }

    public function getPriceAttribute(mixed $value): float
    {
        if ($value !== null) {
            return (float) $value;
        }

        if ($this->relationLoaded('variants')) {
            return (float) $this->variants->min('price');
        }

        return (float) $this->variants()->min('price');
    }

    public function getImageUrlAttribute(): string
    {
        $images = $this->images ?? [];
        $cover = $this->image_path
            ?? $images['front']
            ?? array_values($images)[0]
            ?? null;

        return $this->imageUrl($cover)
            ?? 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=900&q=80';
    }

    /**
     * @return array{front: string, back: string, right: string, left: string}
     */
    public function getGalleryAttribute(): array
    {
        $images = $this->images ?? [];
        $front = $images['front'] ?? array_values($images)[0] ?? null;

        return [
            'front' => $this->imageUrl($front) ?? $this->image_url,
            'back' => $this->imageUrl($images['back'] ?? $images[1] ?? null) ?? $this->image_url,
            'right' => $this->imageUrl($images['right'] ?? $images[2] ?? null) ?? $this->image_url,
            'left' => $this->imageUrl($images['left'] ?? $images[3] ?? null) ?? $this->image_url,
        ];
    }

    private function imageUrl(mixed $path): ?string
    {
        if (! is_string($path) || $path === '') {
            return null;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        return Storage::disk('public')->url($path);
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }

    public function productCategory(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }
}
