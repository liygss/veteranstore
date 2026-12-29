-- ═══════════════════════════════════════════════════════════════
-- MIGRATION 006: tawar harga, ongkir, bukti transfer, dan laporan masalah
-- Jalankan SETELAH 005_marketplace.sql. Aman dijalankan ulang.
-- ═══════════════════════════════════════════════════════════════

-- ───────────────────────────────────────────────────────────────
-- 1. KOLOM & TABEL
-- ───────────────────────────────────────────────────────────────
-- Rekening / e-wallet penjual. Hanya dikirim ke pembeli yang pesanannya sudah diterima.
ALTER TABLE users ADD COLUMN IF NOT EXISTS payment_info TEXT CHECK (char_length(payment_info) <= 300);
ALTER TABLE products ADD COLUMN IF NOT EXISTS negotiable BOOLEAN NOT NULL DEFAULT false;

-- Satu tawaran per pembeli per barang; tawaran baru menimpa yang lama.
-- pending = giliran penjual, countered = giliran pembeli, accepted = berlaku sampai expires_at
CREATE TABLE IF NOT EXISTS offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  price INT NOT NULL CHECK (price > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'countered', 'accepted', 'rejected', 'used')),
  expires_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (buyer_id, product_id)
);
CREATE INDEX IF NOT EXISTS idx_offers_product ON offers (product_id);

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending', 'processed', 'shipped', 'disputed', 'delivered', 'cancelled'));
-- total selalu sudah termasuk shipping_fee
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_fee INT NOT NULL DEFAULT 0 CHECK (shipping_fee BETWEEN 0 AND 1000000);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid'
  CHECK (payment_status IN ('unpaid', 'submitted', 'rejected', 'paid'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_proof TEXT; -- path di bucket payment-proofs
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_updated_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS dispute_reason TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS disputed_by UUID REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_orders_disputed_by ON orders (disputed_by) WHERE disputed_by IS NOT NULL;
DROP INDEX IF EXISTS idx_orders_open;
CREATE INDEX idx_orders_open ON orders (status, status_updated_at) WHERE status IN ('pending', 'processed', 'shipped');

-- Riwayat pesanan. actor_id NULL = otomatis oleh sistem
CREATE TABLE IF NOT EXISTS order_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  event TEXT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_order_events_order ON order_events (order_id, id);
CREATE INDEX IF NOT EXISTS idx_order_events_actor ON order_events (actor_id);

-- Bucket PRIVAT: bukti transfer memuat nama & nomor rekening, dibuka lewat tautan sementara dari backend
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('payment-proofs', 'payment-proofs', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
SET public = false, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ───────────────────────────────────────────────────────────────
-- 2. CHECKOUT: memakai harga tawaran yang sudah disetujui
-- ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION checkout_cart(
  p_user_id UUID, p_product_ids UUID[], p_expected_total BIGINT, p_address TEXT,
  p_phone TEXT, p_delivery TEXT, p_payment TEXT, p_note TEXT
) RETURNS UUID[] LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_line RECORD;
  v_total BIGINT := 0;
  v_lines JSONB := '[]';
  v_ids UUID[];
BEGIN
  -- Kunci berurutan id supaya dua checkout bersamaan tidak deadlock
  PERFORM 1 FROM public.products WHERE id = ANY(p_product_ids) ORDER BY id FOR UPDATE;

  FOR v_line IN
    SELECT p.id, p.name, p.stock, p.status, p.seller_id, p.images->>0 AS image, c.qty,
           LEAST(p.price, o.price) AS price -- LEAST mengabaikan NULL
    FROM public.cart_items c
    JOIN public.products p ON p.id = c.product_id
    LEFT JOIN public.offers o ON o.product_id = p.id AND o.buyer_id = p_user_id
                             AND o.status = 'accepted' AND o.expires_at > now()
    WHERE c.user_id = p_user_id AND c.product_id = ANY(p_product_ids)
  LOOP
    IF v_line.seller_id IS NULL OR v_line.status <> 'active' OR v_line.stock < v_line.qty THEN
      RAISE EXCEPTION 'Stok "%" habis atau kurang. Perbarui keranjangmu.', v_line.name;
    END IF;
    IF v_line.seller_id = p_user_id THEN
      RAISE EXCEPTION '"%" adalah barang jualanmu sendiri.', v_line.name;
    END IF;
    v_total := v_total + v_line.price::BIGINT * v_line.qty;
    v_lines := v_lines || jsonb_build_object('productId', v_line.id, 'name', v_line.name, 'price', v_line.price,
      'qty', v_line.qty, 'image', v_line.image, 'seller', v_line.seller_id);
  END LOOP;

  IF jsonb_array_length(v_lines) = 0
     OR jsonb_array_length(v_lines) <> (SELECT count(DISTINCT x) FROM unnest(p_product_ids) x) THEN
    RAISE EXCEPTION 'Isi keranjang sudah berubah. Muat ulang keranjang lalu coba lagi.';
  END IF;
  IF v_total <> p_expected_total THEN
    RAISE EXCEPTION 'Harga barang baru saja berubah. Periksa total terbaru sebelum memesan.';
  END IF;

  WITH created AS (
    INSERT INTO public.orders (user_id, seller_id, items, total, shipping_address, buyer_phone,
                               delivery_method, payment_method, note, status)
    SELECT p_user_id, (l->>'seller')::UUID, jsonb_agg(l - 'seller' ORDER BY l->>'name'),
           sum((l->>'price')::BIGINT * (l->>'qty')::INT),
           p_address, p_phone, p_delivery, p_payment, p_note, 'pending'
    FROM jsonb_array_elements(v_lines) l
    GROUP BY l->>'seller'
    RETURNING id, seller_id
  ), notified AS (
    INSERT INTO public.notifications (user_id, title, body, link)
    SELECT seller_id, 'Pesanan baru', 'Ada pembeli yang memesan barangmu. Terima atau tolak dalam 3 hari.', '/orders/' || id
    FROM created
  ), logged AS (
    INSERT INTO public.order_events (order_id, actor_id, event) SELECT id, p_user_id, 'created' FROM created
  )
  SELECT array_agg(id) INTO v_ids FROM created;

  UPDATE public.products p
  SET stock = p.stock - (l->>'qty')::INT,
      status = CASE WHEN p.stock = (l->>'qty')::INT THEN 'sold' ELSE p.status END
  FROM jsonb_array_elements(v_lines) l
  WHERE p.id = (l->>'productId')::UUID;

  UPDATE public.offers SET status = 'used', updated_at = now()
  WHERE buyer_id = p_user_id AND product_id = ANY(p_product_ids) AND status = 'accepted';
  DELETE FROM public.cart_items WHERE user_id = p_user_id AND product_id = ANY(p_product_ids);
  RETURN v_ids;
END;
$$;

-- ───────────────────────────────────────────────────────────────
-- 3. ALUR PESANAN
--    pending   ─accept(penjual, +ongkir)→ processed ─ship(penjual)→ shipped ─complete(pembeli)→ delivered
--    Batal: penjual bisa menolak saat pending, atau saat processed selama belum ada pembayaran.
--           Pembeli bisa membatalkan selama belum membayar dan barang belum dikirim
--           (COD: sampai saat ketemuan).
--    Transfer: pay(pembeli) → confirm_payment / reject_payment(penjual).
--           Untuk barang yang diantar, penjual baru bisa mengirim setelah pembayaran dikonfirmasi.
--    dispute(keduanya) menghentikan hitungan otomatis sampai admin memutuskan
--           resolve_cancel / resolve_complete. Pembeli yang melapor juga bisa menutupnya dengan complete.
-- ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION apply_order_status(p_order_id UUID, p_status TEXT, p_reason TEXT)
RETURNS VOID LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_items JSONB;
BEGIN
  UPDATE public.orders
  SET status = p_status, status_updated_at = now(),
      cancel_reason = CASE WHEN p_status = 'cancelled' THEN p_reason ELSE cancel_reason END,
      dispute_reason = CASE WHEN p_status = 'disputed' THEN p_reason ELSE dispute_reason END,
      payment_status = CASE WHEN p_status = 'delivered' AND payment_method = 'cash' THEN 'paid' ELSE payment_status END
  WHERE id = p_order_id
  RETURNING items INTO v_items;

  IF p_status = 'cancelled' THEN
    UPDATE public.products p
    SET stock = p.stock + i.qty,
        status = CASE WHEN p.status = 'sold' THEN 'active' ELSE p.status END
    FROM jsonb_to_recordset(v_items) AS i("productId" UUID, qty INT)
    WHERE p.id = i."productId";
  ELSIF p_status = 'delivered' THEN
    UPDATE public.products p SET sold_count = p.sold_count + i.qty
    FROM jsonb_to_recordset(v_items) AS i("productId" UUID, qty INT)
    WHERE p.id = i."productId";
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION notify_admins(p_order_id UUID, p_reason TEXT)
RETURNS VOID LANGUAGE sql SET search_path = '' AS $$
  INSERT INTO public.notifications (user_id, title, body, link)
  SELECT id, 'Pesanan bermasalah', p_reason, '/orders/' || p_order_id FROM public.users WHERE role = 'admin';
$$;

DROP FUNCTION IF EXISTS order_action(UUID, UUID, BOOLEAN, TEXT, TEXT);
CREATE OR REPLACE FUNCTION order_action(
  p_order_id UUID, p_actor UUID, p_is_admin BOOLEAN, p_action TEXT, p_reason TEXT, p_fee INT, p_proof TEXT
) RETURNS TEXT LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_order public.orders;
  v_buyer BOOLEAN;
  v_seller BOOLEAN;
  v_transfer BOOLEAN;
  v_paid BOOLEAN;
  v_to TEXT;
  v_payment TEXT;
  v_title TEXT;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  v_buyer := COALESCE(p_actor = v_order.user_id, false);
  v_seller := COALESCE(p_actor = v_order.seller_id, false);
  -- Orang luar mendapat jawaban yang sama dengan pesanan yang tidak ada
  IF v_order.id IS NULL OR NOT (p_is_admin OR v_buyer OR v_seller) THEN
    RAISE EXCEPTION 'Pesanan tidak ditemukan.';
  END IF;
  IF p_action IN ('accept', 'reject', 'ship', 'confirm_payment', 'reject_payment') AND NOT v_seller THEN
    RAISE EXCEPTION 'Hanya penjual yang bisa melakukan ini.';
  ELSIF p_action IN ('cancel', 'complete', 'pay') AND NOT v_buyer THEN
    RAISE EXCEPTION 'Hanya pembeli yang bisa melakukan ini.';
  ELSIF p_action = 'dispute' AND NOT (v_buyer OR v_seller) THEN
    RAISE EXCEPTION 'Hanya pembeli atau penjual yang bisa melakukan ini.';
  ELSIF p_action IN ('resolve_cancel', 'resolve_complete') AND NOT p_is_admin THEN
    RAISE EXCEPTION 'Hanya admin yang bisa melakukan ini.';
  END IF;

  v_transfer := v_order.payment_method = 'transfer';
  v_paid := v_order.payment_status = 'paid';

  -- Syarat dengan penjelasan khusus
  IF p_action = 'accept' AND v_order.status = 'pending' AND v_transfer
     AND NOT EXISTS (SELECT 1 FROM public.users WHERE id = v_order.seller_id AND payment_info IS NOT NULL) THEN
    RAISE EXCEPTION 'Pembeli memilih transfer. Isi rekening atau e-wallet di profilmu dulu.';
  END IF;
  IF p_action = 'ship' AND v_order.status = 'processed' AND v_transfer AND v_order.delivery_method = 'delivery' AND NOT v_paid THEN
    RAISE EXCEPTION 'Konfirmasi pembayaran pembeli dulu sebelum mengirim barang.';
  END IF;
  IF p_action = 'complete' AND v_order.status IN ('processed', 'shipped', 'disputed') AND v_transfer AND NOT v_paid THEN
    RAISE EXCEPTION 'Pembayaran belum dikonfirmasi penjual.';
  END IF;

  v_payment := CASE
    WHEN p_action = 'pay' AND v_transfer AND v_order.status IN ('processed', 'shipped')
         AND v_order.payment_status IN ('unpaid', 'rejected') AND p_proof IS NOT NULL THEN 'submitted'
    WHEN p_action = 'confirm_payment' AND v_order.status IN ('processed', 'shipped') AND v_order.payment_status = 'submitted' THEN 'paid'
    WHEN p_action = 'reject_payment'  AND v_order.status IN ('processed', 'shipped') AND v_order.payment_status = 'submitted' THEN 'rejected'
  END;
  v_to := CASE
    WHEN p_action = 'accept' AND v_order.status = 'pending' THEN 'processed'
    WHEN p_action = 'reject' AND (v_order.status = 'pending'
         OR (v_order.status = 'processed' AND v_order.payment_status = 'unpaid')) THEN 'cancelled'
    WHEN p_action = 'ship' AND v_order.status = 'processed' THEN 'shipped'
    WHEN p_action = 'cancel' AND (v_order.status = 'pending'
         OR (v_order.payment_status IN ('unpaid', 'rejected')
             AND (v_order.status = 'processed' OR (v_order.status = 'shipped' AND v_order.delivery_method = 'meetup')))) THEN 'cancelled'
    WHEN p_action = 'complete' AND (v_order.status IN ('processed', 'shipped')
         OR (v_order.status = 'disputed' AND v_order.disputed_by = p_actor)) THEN 'delivered'
    WHEN p_action = 'dispute' AND v_order.status IN ('processed', 'shipped') THEN 'disputed'
    WHEN p_action = 'resolve_cancel' AND v_order.status = 'disputed' THEN 'cancelled'
    WHEN p_action = 'resolve_complete' AND v_order.status = 'disputed' THEN 'delivered'
  END;
  IF v_to IS NULL AND v_payment IS NULL THEN
    RAISE EXCEPTION 'Status pesanan sudah berubah. Muat ulang halaman.';
  END IF;

  IF v_payment IS NOT NULL THEN
    UPDATE public.orders
    SET payment_status = v_payment, payment_updated_at = now(), payment_proof = COALESCE(p_proof, payment_proof)
    WHERE id = p_order_id;
  ELSE
    IF p_action = 'accept' AND v_order.delivery_method = 'delivery' AND COALESCE(p_fee, 0) > 0 THEN
      UPDATE public.orders SET shipping_fee = p_fee, total = total + p_fee WHERE id = p_order_id;
    ELSIF p_action = 'dispute' THEN
      UPDATE public.orders SET disputed_by = p_actor WHERE id = p_order_id;
      PERFORM public.notify_admins(p_order_id, p_reason);
    END IF;
    PERFORM public.apply_order_status(p_order_id, v_to, p_reason);
  END IF;

  INSERT INTO public.order_events (order_id, actor_id, event, note) VALUES (p_order_id, p_actor, p_action, p_reason);

  v_title := CASE p_action
    WHEN 'accept' THEN 'Pesanan diterima penjual'
    WHEN 'reject' THEN 'Pesanan dibatalkan penjual'
    WHEN 'ship' THEN CASE v_order.delivery_method WHEN 'meetup' THEN 'Barang siap untuk COD' ELSE 'Barang sedang diantar' END
    WHEN 'cancel' THEN 'Pesanan dibatalkan pembeli'
    WHEN 'complete' THEN 'Pesanan selesai'
    WHEN 'pay' THEN 'Bukti transfer masuk. Cek rekeningmu'
    WHEN 'confirm_payment' THEN 'Pembayaran dikonfirmasi penjual'
    WHEN 'reject_payment' THEN 'Pembayaran ditolak penjual'
    WHEN 'dispute' THEN 'Pesanan dilaporkan bermasalah'
    WHEN 'resolve_cancel' THEN 'Admin membatalkan pesanan'
    ELSE 'Admin menyelesaikan pesanan' END;

  -- Kabari pihak lain; keputusan admin dikabarkan ke keduanya
  INSERT INTO public.notifications (user_id, title, body, link)
  SELECT uid, v_title,
         CASE WHEN p_reason IS NOT NULL THEN p_reason
              WHEN p_action = 'accept' AND v_order.delivery_method = 'delivery' AND COALESCE(p_fee, 0) > 0
                THEN 'Ada tambahan ongkir. Cek total terbaru di pesananmu.'
              ELSE 'Pesanan #' || left(p_order_id::TEXT, 8) END,
         '/orders/' || p_order_id
  FROM (VALUES (v_order.user_id), (v_order.seller_id)) AS t(uid)
  WHERE uid IS NOT NULL AND (uid <> p_actor OR p_action LIKE 'resolve%');

  RETURN COALESCE(v_to, v_order.status);
END;
$$;

-- Pesanan yang didiamkan. Dipanggil backend saat pesanan dibuka, jadi tidak perlu cron.
--   Batal  : 3 hari tanpa jawaban penjual, atau 3 hari belum ditransfer (barang diantar)
--   Selesai: 7 hari setelah dikirim, kalau pembayarannya beres (tunai atau transfer terkonfirmasi)
--   Admin  : uang sudah dikirim tapi penjual diam, atau transfer tidak beres 7 hari setelah dikirim
CREATE OR REPLACE FUNCTION settle_stale_orders()
RETURNS INT LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_order RECORD;
  v_n INT := 0;
BEGIN
  FOR v_order IN
    SELECT o.id, o.user_id, o.seller_id, d.verdict
    FROM public.orders o CROSS JOIN LATERAL (
      SELECT CASE
        WHEN status = 'pending' AND status_updated_at < now() - interval '3 days'
          THEN ARRAY['cancelled', 'Penjual tidak merespons dalam 3 hari']
        WHEN status = 'processed' AND payment_method = 'transfer' AND delivery_method = 'delivery'
             AND payment_status = 'unpaid' AND status_updated_at < now() - interval '3 days'
          THEN ARRAY['cancelled', 'Belum dibayar dalam 3 hari']
        WHEN status IN ('processed', 'shipped') AND payment_status = 'submitted' AND payment_updated_at < now() - interval '3 days'
          THEN ARRAY['disputed', 'Penjual belum memeriksa bukti transfer selama 3 hari']
        WHEN status = 'processed' AND payment_status = 'paid' AND payment_updated_at < now() - interval '7 days'
          THEN ARRAY['disputed', 'Sudah dibayar 7 hari lalu tapi barang belum dikirim']
        WHEN status = 'shipped' AND status_updated_at < now() - interval '7 days'
          THEN CASE WHEN payment_method = 'cash' OR payment_status = 'paid'
                    THEN ARRAY['delivered', 'Tidak ada konfirmasi pembeli dalam 7 hari']
                    ELSE ARRAY['disputed', 'Pembayaran belum beres 7 hari setelah barang dikirim'] END
      END AS verdict
    ) d
    WHERE o.status IN ('pending', 'processed', 'shipped') AND d.verdict IS NOT NULL
    LIMIT 100 FOR UPDATE OF o SKIP LOCKED
  LOOP
    PERFORM public.apply_order_status(v_order.id, v_order.verdict[1], v_order.verdict[2]);
    IF v_order.verdict[1] = 'disputed' THEN
      PERFORM public.notify_admins(v_order.id, v_order.verdict[2]);
    END IF;
    INSERT INTO public.order_events (order_id, event, note)
    VALUES (v_order.id, 'auto_' || v_order.verdict[1], v_order.verdict[2]);
    INSERT INTO public.notifications (user_id, title, body, link)
    SELECT uid,
           CASE v_order.verdict[1] WHEN 'cancelled' THEN 'Pesanan dibatalkan otomatis'
             WHEN 'delivered' THEN 'Pesanan selesai otomatis' ELSE 'Pesanan diteruskan ke admin' END,
           v_order.verdict[2], '/orders/' || v_order.id
    FROM (VALUES (v_order.user_id), (v_order.seller_id)) AS t(uid)
    WHERE uid IS NOT NULL;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$$;

-- ───────────────────────────────────────────────────────────────
-- 4. HAK AKSES: hanya lewat backend
-- ───────────────────────────────────────────────────────────────
ALTER TABLE offers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON offers, order_events FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT ALL ON offers, order_events TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
