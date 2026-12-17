<?php

namespace App\Models;

use Filament\Models\Contracts\FilamentUser;
use Filament\Panel;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\SoftDeletes;

class User extends Authenticatable implements FilamentUser
{
    use HasFactory, Notifiable, SoftDeletes;

    protected $fillable = [
        'name',
        'email',
        'phone',
        'password',
        'role',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function canAccessPanel(Panel $panel): bool
    {
        if ($panel->getId() === 'admin') {
            return in_array($this->role, ['admin', 'super_admin'], true);
        }

        if ($panel->getId() === 'seller') {
            return $this->shop()
                ->where('status', 'approved')
                ->where('is_verified', true)
                ->exists();
        }

        return false;
    }

    public function shop(): HasOne
    {
        return $this->hasOne(Shop::class);
    }

    public function parentOrders(): HasMany
    {
        return $this->hasMany(ParentOrder::class);
    }

    public function deliveryAddresses(): HasMany
    {
        return $this->hasMany(DeliveryAddress::class);
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isApprovedSeller(): bool
    {
        return $this->shop !== null
            && $this->shop->status === 'approved'
            && $this->shop->is_verified;
    }
}
