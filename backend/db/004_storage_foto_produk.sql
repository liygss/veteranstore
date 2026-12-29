-- ═══════════════════════════════════════════════════════════════
-- MIGRATION 004: foto produk disimpan di Supabase Storage
-- Jalankan di Supabase SQL Editor SETELAH 003_stok_barang.sql.
-- Aman dijalankan ulang.
-- ═══════════════════════════════════════════════════════════════

-- Bucket publik: siapa pun bisa melihat foto lewat link-nya.
-- Sengaja tanpa policy: upload & hapus hanya lewat backend (service role).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;
