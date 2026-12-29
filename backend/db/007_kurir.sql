-- ═══════════════════════════════════════════════════════════════
-- MIGRATION 007: Kurir Veteran Store & ongkir penjual yang tampil sejak checkout
-- Jalankan SETELAH 006_nego_bayar_sengketa.sql. Aman dijalankan ulang.
--
-- delivery (diantar penjual): ongkir = users.delivery_fee, masuk ke orders.total, dibayar ke penjual
-- courier  (kurir)          : ongkir = tarif zona, TIDAK masuk orders.total (kolom courier_fee),
--                             dibayar pembeli langsung ke kurir. Barang wajib ditransfer ke penjual dulu.
-- ═══════════════════════════════════════════════════════════════
ALTER TABLE users ADD COLUMN IF NOT EXISTS self_delivery BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS delivery_fee INT NOT NULL DEFAULT 0 CHECK (delivery_fee BETWEEN 0 AND 1000000);
ALTER TABLE users ADD COLUMN IF NOT EXISTS pickup_address TEXT CHECK (char_length(pickup_address) <= 300);

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_delivery_method_check;
ALTER TABLE orders ADD CONSTRAINT orders_delivery_method_check CHECK (delivery_method IN ('meetup', 'delivery', 'courier'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_fee INT NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_zone TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_address TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_id UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_photo TEXT; -- path di bucket payment-proofs (privat)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_delivered_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_orders_courier ON orders (courier_id) WHERE courier_id IS NOT NULL;

-- Satu baris pengaturan. zones = [{"name": "...", "fee": 5000}], nama zona unik
CREATE TABLE IF NOT EXISTS courier_settings (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  is_open BOOLEAN NOT NULL DEFAULT true,
  note TEXT CHECK (char_length(note) <= 200),
  zones JSONB NOT NULL DEFAULT '[]'
);
INSERT INTO courier_settings (note, zones) VALUES ('Hanya barang yang muat di motor.',
  '[{"name": "Dalam kampus", "fee": 5000}, {"name": "Sekitar kampus (Rungkut, Gunung Anyar)", "fee": 8000}, {"name": "Lebih jauh", "fee": 15000}]')
ON CONFLICT DO NOTHING;

-- Checkout + ongkir. p_expected_total = semua yang dibayar pembeli, termasuk ongkir.
CREATE OR REPLACE FUNCTION place_order(
  p_user_id UUID, p_product_ids UUID[], p_expected_total BIGINT, p_address TEXT,
  p_phone TEXT, p_delivery TEXT, p_payment TEXT, p_note TEXT, p_zone TEXT
) RETURNS UUID[] LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_sellers UUID[];
  v_fee INT := 0;
  v_fees BIGINT := 0;
  v_ids UUID[];
BEGIN
  SELECT array_agg(DISTINCT seller_id) INTO v_sellers FROM public.products
  WHERE id = ANY(p_product_ids) AND seller_id IS NOT NULL;

  IF p_delivery = 'delivery' THEN
    -- Dikunci supaya ongkir yang dicek sama dengan yang dicatat
    PERFORM 1 FROM public.users WHERE id = ANY(v_sellers) ORDER BY id FOR SHARE;
    IF EXISTS (SELECT 1 FROM public.users WHERE id = ANY(v_sellers) AND NOT self_delivery) THEN
      RAISE EXCEPTION 'Penjual ini tidak mengantar sendiri. Pilih COD atau kurir.';
    END IF;
    SELECT sum(delivery_fee) INTO v_fees FROM public.users WHERE id = ANY(v_sellers);
  ELSIF p_delivery = 'courier' THEN
    IF p_payment <> 'transfer' THEN
      RAISE EXCEPTION 'Barang yang diantar kurir dibayar lewat transfer ke penjual.';
    END IF;
    SELECT (z->>'fee')::INT INTO v_fee FROM public.courier_settings s, jsonb_array_elements(s.zones) z
    WHERE s.is_open AND z->>'name' = p_zone;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Kurir sedang tutup atau zonanya sudah berubah. Muat ulang keranjang.';
    END IF;
    v_fees := v_fee::BIGINT * cardinality(v_sellers);
  END IF;

  v_ids := public.checkout_cart(p_user_id, p_product_ids, p_expected_total - COALESCE(v_fees, 0),
                                p_address, p_phone, p_delivery, p_payment, p_note);
  IF p_delivery = 'delivery' THEN
    UPDATE public.orders o SET shipping_fee = u.delivery_fee, total = o.total + u.delivery_fee
    FROM public.users u WHERE o.id = ANY(v_ids) AND u.id = o.seller_id;
  ELSIF p_delivery = 'courier' THEN
    UPDATE public.orders SET courier_fee = v_fee, courier_zone = p_zone WHERE id = ANY(v_ids);
  END IF;
  RETURN v_ids;
END;
$$;

-- Aturan tambahan untuk pesanan kurir, berlaku untuk semua perubahan status (order_action, dst.)
CREATE OR REPLACE FUNCTION guard_courier_order()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'processed' THEN
      SELECT pickup_address INTO NEW.pickup_address FROM public.users WHERE id = NEW.seller_id;
      IF NEW.pickup_address IS NULL THEN
        RAISE EXCEPTION 'Pembeli memilih kurir. Isi alamat jemput barang di profilmu dulu.';
      END IF;
    ELSIF NEW.status = 'shipped' AND NEW.courier_id IS NULL THEN
      RAISE EXCEPTION 'Barang ini dijemput Kurir Veteran Store.';
    ELSIF NEW.status = 'delivered' AND OLD.status <> 'disputed' AND NEW.courier_delivered_at IS NULL THEN
      RAISE EXCEPTION 'Kurir belum menandai barang ini sampai.';
    END IF;
  END IF;
  IF NEW.payment_status = 'paid' AND OLD.payment_status <> 'paid' AND NEW.status = 'processed' THEN
    INSERT INTO public.notifications (user_id, title, body, link)
    SELECT id, 'Barang siap dijemput', NEW.courier_zone, '/kurir' FROM public.users WHERE role = 'admin';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS orders_guard_courier ON orders;
CREATE TRIGGER orders_guard_courier BEFORE UPDATE ON orders
  FOR EACH ROW WHEN (NEW.delivery_method = 'courier') EXECUTE FUNCTION guard_courier_order();

-- Aksi kurir (backend memastikan p_actor admin):
--   pickup: lunas & processed → shipped | drop: catat foto & waktu sampai | courier_fail → disputed
CREATE OR REPLACE FUNCTION courier_action(p_order_id UUID, p_actor UUID, p_action TEXT, p_reason TEXT, p_photo TEXT)
RETURNS TEXT LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_order public.orders;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id AND delivery_method = 'courier' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pesanan tidak ditemukan.'; END IF;

  IF p_action = 'pickup' AND v_order.status = 'processed' AND v_order.payment_status = 'paid' THEN
    UPDATE public.orders SET courier_id = p_actor WHERE id = p_order_id;
    PERFORM public.apply_order_status(p_order_id, 'shipped', NULL);
  ELSIF p_action = 'drop' AND v_order.status = 'shipped' AND v_order.courier_delivered_at IS NULL AND p_photo IS NOT NULL THEN
    UPDATE public.orders SET courier_delivered_at = now(), courier_photo = p_photo WHERE id = p_order_id;
  ELSIF p_action = 'courier_fail' AND v_order.payment_status = 'paid' AND v_order.courier_delivered_at IS NULL
        AND v_order.status IN ('processed', 'shipped') THEN
    PERFORM public.apply_order_status(p_order_id, 'disputed', p_reason);
  ELSE
    RAISE EXCEPTION 'Status pesanan sudah berubah. Muat ulang halaman.';
  END IF;

  INSERT INTO public.order_events (order_id, actor_id, event, note) VALUES (p_order_id, p_actor, p_action, p_reason);
  INSERT INTO public.notifications (user_id, title, body, link)
  SELECT uid, CASE p_action WHEN 'pickup' THEN 'Barang sudah dijemput kurir'
                            WHEN 'drop' THEN 'Barang sudah sampai' ELSE 'Pengantaran gagal' END,
         COALESCE(p_reason, 'Pesanan #' || left(p_order_id::TEXT, 8)), '/orders/' || p_order_id
  FROM (VALUES (v_order.user_id), (v_order.seller_id)) AS t(uid) WHERE uid IS NOT NULL;
  RETURN (SELECT status FROM public.orders WHERE id = p_order_id);
END;
$$;

CREATE OR REPLACE FUNCTION courier_stats()
RETURNS JSONB LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'today_count', count(*) FILTER (WHERE d >= date_trunc('day', n)),
    'today_fee', COALESCE(sum(courier_fee) FILTER (WHERE d >= date_trunc('day', n)), 0),
    'month_count', count(*) FILTER (WHERE d >= date_trunc('month', n)),
    'month_fee', COALESCE(sum(courier_fee) FILTER (WHERE d >= date_trunc('month', n)), 0))
  FROM (SELECT courier_fee, courier_delivered_at AT TIME ZONE 'Asia/Jakarta' AS d, now() AT TIME ZONE 'Asia/Jakarta' AS n
        FROM public.orders WHERE courier_delivered_at IS NOT NULL) x;
$$;

-- Sama seperti 006, ditambah aturan kurir: selesai 2 hari setelah sampai, ke admin jika 7 hari belum sampai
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
        WHEN status = 'processed' AND payment_method = 'transfer' AND delivery_method <> 'meetup'
             AND payment_status = 'unpaid' AND status_updated_at < now() - interval '3 days'
          THEN ARRAY['cancelled', 'Belum dibayar dalam 3 hari']
        WHEN status IN ('processed', 'shipped') AND payment_status = 'submitted' AND payment_updated_at < now() - interval '3 days'
          THEN ARRAY['disputed', 'Penjual belum memeriksa bukti transfer selama 3 hari']
        WHEN status = 'processed' AND payment_status = 'paid' AND payment_updated_at < now() - interval '7 days'
          THEN ARRAY['disputed', 'Sudah dibayar 7 hari lalu tapi barang belum dikirim']
        WHEN status = 'shipped' AND courier_delivered_at < now() - interval '2 days'
          THEN ARRAY['delivered', 'Tidak ada keluhan pembeli 2 hari setelah barang sampai']
        WHEN status = 'shipped' AND delivery_method = 'courier' AND courier_delivered_at IS NOT NULL THEN NULL
        WHEN status = 'shipped' AND status_updated_at < now() - interval '7 days' THEN CASE
          WHEN delivery_method = 'courier' THEN ARRAY['disputed', 'Kurir belum mengantar 7 hari setelah barang dijemput']
          WHEN payment_method = 'cash' OR payment_status = 'paid'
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

ALTER TABLE courier_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON courier_settings FROM anon, authenticated;
GRANT ALL ON courier_settings TO service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
