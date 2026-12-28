-- ═══════════════════════════════════════════════════════════════
-- MIGRATION 003: stok barang (1 listing bisa punya banyak unit)
-- Jalankan di Supabase SQL Editor SETELAH 002_flow_jual_beli.sql.
-- Aman dijalankan ulang.
-- ═══════════════════════════════════════════════════════════════

-- 1. Kolom stok = jumlah unit yang masih bisa dibeli
ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INT NOT NULL DEFAULT 1;
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_stock_check;
ALTER TABLE products ADD CONSTRAINT products_stock_check CHECK (stock >= 0);

-- 2. Dulu barang 'reserved' = sudah diambil pesanan. Sekarang stoknya saja yang dikurangi.
--    status 'sold' sekarang berarti stok habis.
UPDATE products SET stock = 0, status = 'sold' WHERE status IN ('reserved', 'sold');

-- 3. Ambil stok secara atomik saat checkout.
--    Hanya berhasil jika barang aktif dan stok cukup; jika stok jadi 0 → status 'sold' (habis).
CREATE OR REPLACE FUNCTION reserve_stock(p_product_id UUID, p_qty INT)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE products
  SET stock  = stock - p_qty,
      status = CASE WHEN stock - p_qty = 0 THEN 'sold' ELSE status END
  WHERE id = p_product_id
    AND status = 'active'
    AND p_qty > 0
    AND stock >= p_qty;
  RETURN FOUND;
END;
$$;

-- 4. Kembalikan stok saat pesanan dibatalkan / ditolak.
--    Barang yang tadinya habis tampil lagi; barang yang disembunyikan penjual tetap tersembunyi.
CREATE OR REPLACE FUNCTION release_stock(p_product_id UUID, p_qty INT)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE products
  SET stock  = stock + p_qty,
      status = CASE WHEN status = 'sold' THEN 'active' ELSE status END
  WHERE id = p_product_id
    AND p_qty > 0;
END;
$$;

-- 5. Fungsi ini hanya boleh dipanggil backend (service role), bukan dari browser
REVOKE ALL ON FUNCTION reserve_stock(UUID, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION release_stock(UUID, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION reserve_stock(UUID, INT) TO service_role;
GRANT EXECUTE ON FUNCTION release_stock(UUID, INT) TO service_role;
