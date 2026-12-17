<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Order extends Model
{
    protected $fillable = [
        'order_code',
        'parent_order_id',
        'order_number',
        'user_id',
        'buyer_id',
        'shop_id',
        'product_id',
        'quantity',
        'body_measurement_id',
        'order_type',
        'standard_size',
        'subtotal',
        'total_amount',
        'total_price',
        'shipping_courier',
        'courier_code',
        'shipping_cost',
        'service_fee',
        'platform_commission',
        'seller_net_income',
        'platform_fee',
        'seller_net_amount',
        'platform_commission_status',
        'platform_commission_paid_at',
        'dispute_reason',
        'payment_method',
        'shipping_address',
        'status',
        'tracking_number',
        'buyer_notes',
    ];

    protected function casts(): array
    {
        return [
            'platform_commission_paid_at' => 'datetime',
        ];
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function productSubtotal(): float
    {
        $subtotal = $this->getAttribute('subtotal');

        if ($subtotal !== null) {
            return max(0, (float) $subtotal);
        }

        $orderTotal = $this->getAttribute('total_amount') ?? $this->getAttribute('total_price') ?? 0;

        return max(0, (float) $orderTotal - (float) $this->shipping_cost);
    }

    public function grossTotal(): float
    {
        $orderTotal = $this->getAttribute('total_amount') ?? $this->getAttribute('total_price');

        if ($orderTotal !== null && (float) $orderTotal > 0) {
            return (float) $orderTotal;
        }

        return $this->productSubtotal() + (float) $this->shipping_cost;
    }

    public function platformFeeAmount(): float
    {
        return max(
            0,
            (float) $this->getAttribute('platform_fee'),
            (float) $this->getAttribute('platform_commission'),
        );
    }

    public function sellerNetAmount(): float
    {
        $sellerNet = $this->getAttribute('seller_net_amount') ?? $this->getAttribute('seller_net_income');

        return $sellerNet !== null && (float) $sellerNet > 0
            ? (float) $sellerNet
            : max(0, $this->productSubtotal() - $this->platformFeeAmount());
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function measurement(): BelongsTo
    {
        return $this->belongsTo(BodyMeasurement::class, 'body_measurement_id');
    }
}
