-- ═══════════════════════════════════════════════════════════════
-- MIGRATION 002: alur jual-beli (1 akun = pembeli sekaligus penjual)
-- Jalankan sekali di Supabase SQL Editor setelah migration.sql.
-- Aman dijalankan ulang.
-- ═══════════════════════════════════════════════════════════════

-- 1. Pesanan dipecah per penjual: setiap order punya seller_id
ALTER TABLE orders ADD COLUMN IF NOT EXISTS seller_id UUID REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_orders_seller ON orders(seller_id);

-- 2. Status produk 'reserved' = sudah dipesan, menunggu transaksi selesai
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_status_check;
ALTER TABLE products ADD CONSTRAINT products_status_check
  CHECK (status IN ('active', 'reserved', 'sold', 'inactive'));

-- 3. Perbaiki data lama: items/images dulu tersimpan sebagai string JSON, bukan array
UPDATE orders   SET items  = (items  #>> '{}')::jsonb WHERE jsonb_typeof(items)  = 'string';
UPDATE products SET images = (images #>> '{}')::jsonb WHERE jsonb_typeof(images) = 'string';

-- 4. Isi seller_id untuk pesanan lama berdasarkan produk pertama di dalamnya
UPDATE orders o
SET seller_id = p.seller_id
FROM products p
WHERE o.seller_id IS NULL
  AND jsonb_typeof(o.items) = 'array'
  AND p.id::text = o.items->0->>'productId';

-- 5. Barang bekas = 1 unit per listing
UPDATE cart_items SET qty = 1 WHERE qty <> 1;

-- 6. Tidak ada lagi role 'seller' terpisah: semua mahasiswa bisa jual & beli
UPDATE users SET role = 'customer' WHERE role = 'seller';

-- 7. Role dari metadata signup tidak boleh dipercaya (cegah daftar sebagai admin)
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, email, role, avatar)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'customer',
    COALESCE(NEW.raw_user_meta_data->>'avatar', NEW.raw_user_meta_data->>'picture')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- Hanya dipanggil oleh trigger, bukan lewat API
REVOKE ALL ON FUNCTION handle_new_user() FROM PUBLIC, anon, authenticated;
