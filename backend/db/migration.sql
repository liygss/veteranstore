-- ═══════════════════════════════════════════════════════════════
-- MIGRATION: MySQL → Supabase PostgreSQL
-- Jalankan SQL ini di Supabase SQL Editor (Dashboard → SQL)
-- ═══════════════════════════════════════════════════════════════

-- Urutan untuk instalasi baru: migration.sql → 002_flow_jual_beli.sql → 003_stok_barang.sql → 004_storage_foto_produk.sql → 005_marketplace.sql → 006_nego_bayar_sengketa.sql → 007_kurir.sql → 008_pemberitahuan.sql

-- 1. TABEL USERS (terhubung ke Supabase Auth)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT DEFAULT 'customer' CHECK (role IN ('customer', 'seller', 'admin')),
  avatar TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Auto-create user profile saat signup Supabase Auth
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, email, role, avatar)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'customer', -- role tidak boleh diambil dari metadata signup
    COALESCE(NEW.raw_user_meta_data->>'avatar', NEW.raw_user_meta_data->>'picture')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- Hanya dipanggil oleh trigger, bukan lewat API
REVOKE ALL ON FUNCTION handle_new_user() FROM PUBLIC, anon, authenticated;

-- Trigger: auto insert user profile
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 2. TABEL PRODUCTS
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price INT NOT NULL,
  stock INT NOT NULL DEFAULT 1 CHECK (stock >= 0), -- unit yang masih bisa dibeli
  category TEXT,
  size TEXT,
  "condition" TEXT DEFAULT 'Baik',
  images JSONB DEFAULT '[]'::jsonb,
  seller_id UUID REFERENCES users(id) ON DELETE SET NULL,
  seller_name TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'reserved', 'sold', 'inactive')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. TABEL CART_ITEMS
CREATE TABLE IF NOT EXISTS cart_items (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  qty INT DEFAULT 1,
  PRIMARY KEY (user_id, product_id)
);

-- 4. TABEL ORDERS
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,   -- pembeli
  seller_id UUID REFERENCES users(id) ON DELETE SET NULL, -- penjual (1 order = 1 penjual)
  items JSONB DEFAULT '[]'::jsonb,
  total INT DEFAULT 0,
  shipping_address TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'shipped', 'delivered', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ═══════════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY (RLS)
-- Backend memakai service_role key yang otomatis melewati RLS, jadi tidak butuh policy.
-- Jangan buat policy USING (true) tanpa "TO service_role": itu berlaku untuk semua orang.
-- ═══════════════════════════════════════════════════════════════
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Hapus policy lama yang membuka akses penuh ke siapa pun pemegang anon key
DROP POLICY IF EXISTS "Service role full access" ON users;
DROP POLICY IF EXISTS "Service role full access" ON products;
DROP POLICY IF EXISTS "Service role full access" ON cart_items;
DROP POLICY IF EXISTS "Service role full access" ON orders;

-- Policy: semua orang bisa baca produk aktif (public marketplace)
DROP POLICY IF EXISTS "Public read products" ON products;
CREATE POLICY "Public read products" ON products FOR SELECT USING (status = 'active');

-- ═══════════════════════════════════════════════════════════════
-- INDEX untuk performa
-- ═══════════════════════════════════════════════════════════════
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_seller ON products(seller_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_seller ON orders(seller_id);
CREATE INDEX IF NOT EXISTS idx_cart_user ON cart_items(user_id);
