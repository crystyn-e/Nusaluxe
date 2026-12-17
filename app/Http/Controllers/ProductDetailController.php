<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Inertia\Inertia;
use Inertia\Response;

class ProductDetailController extends Controller
{
    public function show(Product $product): Response
    {
        $product->load(['shop', 'variants']);

        abort_unless(
            $product->is_active
                && $product->shop?->is_verified
                && $product->shop?->status === 'approved',
            404,
        );

        return Inertia::render('Products/Show', [
            'product' => $product,
        ]);
    }
}
