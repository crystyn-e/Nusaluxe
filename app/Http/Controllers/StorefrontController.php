<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use App\Models\Shop;
use Inertia\Inertia;
use Inertia\Response;

class StorefrontController extends Controller
{
    public function index(): Response
    {
        $categories = Category::all();

        $featuredProducts = Product::with(['shop', 'category', 'variants'])
            ->where('is_active', true)
            ->whereHas('shop', fn ($query) => $query
                ->where('is_verified', true)
                ->where('status', 'approved'))
            ->latest()
            ->take(8)
            ->get();

        $curatedArtisans = Shop::where('status', 'approved')
            ->where('is_verified', true)
            ->withCount('products')
            ->take(4)
            ->get();

        return Inertia::render('Welcome', [
            'categories' => $categories,
            'featuredProducts' => $featuredProducts,
            'curatedArtisans' => $curatedArtisans,
        ]);
    }
}
