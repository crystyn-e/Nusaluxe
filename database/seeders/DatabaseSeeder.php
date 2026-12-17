<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Shop;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Akun Super Admin Nusaluxe
        $superAdmin = User::firstOrCreate(
            ['email' => 'admin@nusaluxe.test'],
            [
                'name' => 'Super Admin Nusaluxe',
                'phone' => '081200000001',
                'password' => Hash::make('password'),
                'role' => 'super_admin',
            ],
        );
        $superAdmin->forceFill(['role' => 'super_admin'])->save();

        User::where('email', 'admin@nusaluxe.id')->update([
            'name' => 'Admin Nusaluxe',
            'role' => 'admin',
        ]);

        // 2. Akun Mitra 1: Desainer Kebaya & Evening Gown
        $designerUser = User::create([
            'name' => 'Aurelia Wijaya',
            'email' => 'aurelia@nusaluxe.test',
            'phone' => '081200000002',
            'password' => Hash::make('password'),
            'role' => 'user',
        ]);

        $designerShop = Shop::create([
            'user_id' => $designerUser->id,
            'name' => 'Maison Aurelia Couture',
            'slug' => 'maison-aurelia-couture',
            'specialty' => 'designer',
            'description' => 'Rumah mode adi busana yang memadukan siluet gaun malam modern dengan sulaman tangan kebaya dan tenun sutra Nusantara.',
            'city_id' => '152',
            'city_name' => 'Jakarta Selatan',
            'portfolio_url' => 'https://instagram.com/maisonaurelia',
            'status' => 'approved',
            'is_verified' => true,
            'bank_name' => 'BCA',
            'bank_account_number' => '8830192837',
            'bank_account_name' => 'Aurelia Wijaya',
        ]);

        Wallet::create([
            'shop_id' => $designerShop->id,
            'pending_balance' => 0,
            'available_balance' => 0,
        ]);

        // 3. Akun Mitra 2: Master Tailor Jas Pria Bespoke
        $tailorUser = User::create([
            'name' => 'Hendra Kusuma',
            'email' => 'hendra@nusaluxe.test',
            'phone' => '081200000003',
            'password' => Hash::make('password'),
            'role' => 'user',
        ]);

        $tailorShop = Shop::create([
            'user_id' => $tailorUser->id,
            'name' => 'Sartoria Nusantara Bespoke',
            'slug' => 'sartoria-nusantara-bespoke',
            'specialty' => 'tailor',
            'description' => 'Master tailor spesialis setelan jas pria full-canvas berbahan wol murni dan aksen tenun ikat eksklusif untuk pernikahan dan gala.',
            'city_id' => '23',
            'city_name' => 'Bandung',
            'portfolio_url' => 'https://instagram.com/sartorianusantara',
            'status' => 'approved',
            'is_verified' => true,
            'bank_name' => 'Mandiri',
            'bank_account_number' => '130009817263',
            'bank_account_name' => 'Hendra Kusuma',
        ]);

        Wallet::create([
            'shop_id' => $tailorShop->id,
            'pending_balance' => 0,
            'available_balance' => 0,
        ]);

        // 4. Akun Pembeli Contoh
        User::create([
            'name' => 'Clarissa Tan',
            'email' => 'pembeli@nusaluxe.test',
            'phone' => '081200000004',
            'password' => Hash::make('password'),
            'role' => 'user',
        ]);

        // 5. Kategori Utama Nusaluxe
        $catEvening = Category::create([
            'name' => 'Evening Gown',
            'slug' => 'evening-gown',
            'image' => 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=900&q=80',
        ]);

        $catEthnic = Category::create([
            'name' => 'Modern Ethnic & Kebaya',
            'slug' => 'modern-ethnic-kebaya',
            'image' => 'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=900&q=80',
        ]);

        $catSuits = Category::create([
            'name' => 'Bespoke Suits',
            'slug' => 'bespoke-suits',
            'image' => 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=900&q=80',
        ]);

        $catGlamour = Category::create([
            'name' => 'Glamour Couture',
            'slug' => 'glamour-couture',
            'image' => 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=900&q=80',
        ]);

        // 6. Produk Kurasi 1: Evening Gown (Ready + Custom Size)
        $prod1 = Product::create([
            'shop_id' => $designerShop->id,
            'category_id' => $catEvening->id,
            'name' => 'Seraphina Champagne Silk Drape Gown',
            'slug' => 'seraphina-champagne-silk-drape-gown',
            'description' => 'Gaun malam berpotongan bias-cut dari 100% sutra mulberry murni dengan detail draping asimetris di bahu dan belahan samping elegan.',
            'material' => '100% Mulberry Silk Satin',
            'occasion' => 'Gala Dinner & Red Carpet',
            'is_custom_size' => true,
            'preorder_days' => 10,
            'weight' => 850,
            'images' => [
                'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=1000&q=85',
                'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1000&q=85',
            ],
            'is_active' => false,
        ]);

        ProductVariant::create([
            'product_id' => $prod1->id,
            'size_label' => 'S',
            'color' => 'Champagne Gold',
            'chest_cm' => 84.0,
            'waist_cm' => 66.0,
            'length_cm' => 145.0,
            'price' => 4850000,
            'stock' => 3,
        ]);

        ProductVariant::create([
            'product_id' => $prod1->id,
            'size_label' => 'M',
            'color' => 'Champagne Gold',
            'chest_cm' => 88.0,
            'waist_cm' => 70.0,
            'length_cm' => 147.0,
            'price' => 4850000,
            'stock' => 2,
        ]);

        // 7. Produk Kurasi 2: Modern Ethnic & Kebaya
        $prod2 = Product::create([
            'shop_id' => $designerShop->id,
            'category_id' => $catEthnic->id,
            'name' => 'Kartini Midnight Velvet & Songket Ensemble',
            'slug' => 'kartini-midnight-velvet-songket-ensemble',
            'description' => 'Kebaya Kartini modern berbahan beludru sutra hitam pekat dengan payet kristal tangan, dipadukan kain songket Palembang tenun tangan.',
            'material' => 'Silk Velvet & Tenun Songket Asli',
            'occasion' => 'Pernikahan & Wisuda',
            'is_custom_size' => true,
            'preorder_days' => 14,
            'weight' => 1100,
            'images' => [
                'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=1000&q=85',
            ],
            'is_active' => false,
        ]);

        ProductVariant::create([
            'product_id' => $prod2->id,
            'size_label' => 'M',
            'color' => 'Obsidian Black',
            'chest_cm' => 90.0,
            'waist_cm' => 72.0,
            'length_cm' => 95.0,
            'price' => 6200000,
            'stock' => 2,
        ]);

        // 8. Produk Kurasi 3: Bespoke Tuxedo Suit
        $prod3 = Product::create([
            'shop_id' => $tailorShop->id,
            'category_id' => $catSuits->id,
            'name' => 'The Nusantara Peak-Lapel Wool Tuxedo',
            'slug' => 'the-nusantara-peak-lapel-wool-tuxedo',
            'description' => 'Setelan tuksedo pria konstruksi full-canvas menggunakan wol Super 130s dengan kerah peak-lapel satin sutra dan lapisan dalam motif batik parang.',
            'material' => 'Super 130s Virgin Wool & Silk Lapel',
            'occasion' => 'Black Tie & Wedding',
            'is_custom_size' => true,
            'preorder_days' => 14,
            'weight' => 1400,
            'images' => [
                'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1000&q=85',
            ],
            'is_active' => false,
        ]);

        ProductVariant::create([
            'product_id' => $prod3->id,
            'size_label' => 'L (50)',
            'color' => 'Midnight Charcoal',
            'chest_cm' => 102.0,
            'waist_cm' => 86.0,
            'length_cm' => 75.0,
            'price' => 7500000,
            'stock' => 4,
        ]);

        // 9. Produk Kurasi 4: Glamour Couture
        $prod4 = Product::create([
            'shop_id' => $designerShop->id,
            'category_id' => $catGlamour->id,
            'name' => 'Celestia Hand-Beaded Tulle Column Dress',
            'slug' => 'celestia-hand-beaded-tulle-column-dress',
            'description' => 'Gaun siluet kolom berbahan French tulle halus dengan taburan ribuan payet mutiara air tawar yang dijahit satu per satu selama 120 jam.',
            'material' => 'French Tulle & Freshwater Pearls',
            'occasion' => 'Engagement & Gala',
            'is_custom_size' => true,
            'preorder_days' => 21,
            'weight' => 950,
            'images' => [
                'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=1000&q=85',
            ],
            'is_active' => false,
        ]);

        ProductVariant::create([
            'product_id' => $prod4->id,
            'size_label' => 'S',
            'color' => 'Ivory Pearl',
            'chest_cm' => 84.0,
            'waist_cm' => 65.0,
            'length_cm' => 142.0,
            'price' => 8900000,
            'stock' => 1,
        ]);
    }
}
