-- ═══════════════════════════════════════════════════════════════
-- MIGRATION 005: fitur marketplace lengkap + pengetatan keamanan
-- Jalankan SETELAH 004_storage_foto_produk.sql. Aman dijalankan ulang.
-- ═══════════════════════════════════════════════════════════════

-- ───────────────────────────────────────────────────────────────
-- 1. HANYA MAHASISWA UPN YANG BOLEH DAFTAR
--    pattern = '@domain' (semua email di domain itu) atau satu alamat email utuh.
--    Dicek di database, jadi berlaku juga untuk login Google dan panggilan API langsung.
-- ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS allowed_signups (
  pattern TEXT PRIMARY KEY CHECK (pattern = lower(pattern) AND position('@' in pattern) > 0),
  note TEXT
);
INSERT INTO allowed_signups (pattern, note)
VALUES ('@student.upnjatim.ac.id', 'Mahasiswa UPN Veteran Jawa Timur')
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION is_email_allowed(p_email TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.allowed_signups
    WHERE pattern IN (lower(p_email), '@' || split_part(lower(p_email), '@', 2))
  );
$$;

-- ───────────────────────────────────────────────────────────────
-- 2. PROFIL
-- ───────────────────────────────────────────────────────────────
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS faculty TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_email_allowed(NEW.email) THEN
    RAISE EXCEPTION 'EMAIL_NOT_ALLOWED: hanya email mahasiswa UPN yang bisa mendaftar';
  END IF;
  INSERT INTO public.users (id, name, email, role, avatar)
  VALUES (
    NEW.id,
    left(COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''),
      NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
      split_part(NEW.email, '@', 1)), 80),
    NEW.email,
    'customer', -- role tidak boleh diambil dari metadata signup
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture')
  );
  RETURN NEW;
END;
$$;

-- Ganti email lewat Supabase Auth juga harus tetap email UPN, dan profil ikut diperbarui
CREATE OR REPLACE FUNCTION handle_user_email_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_email_allowed(NEW.email) THEN
    RAISE EXCEPTION 'EMAIL_NOT_ALLOWED: hanya email mahasiswa UPN yang bisa dipakai';
  END IF;
  UPDATE public.users SET email = NEW.email WHERE id = NEW.id;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS on_auth_user_email_changed ON auth.users;
CREATE TRIGGER on_auth_user_email_changed
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW WHEN (OLD.email IS DISTINCT FROM NEW.email)
  EXECUTE FUNCTION handle_user_email_change();

-- ───────────────────────────────────────────────────────────────
-- 3. PRODUK: jumlah terjual, hapus lunak, pencarian
-- ───────────────────────────────────────────────────────────────
ALTER TABLE products ADD COLUMN IF NOT EXISTS sold_count INT NOT NULL DEFAULT 0;
ALTER TABLE products ALTER COLUMN status SET NOT NULL;
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_status_check;
ALTER TABLE products ADD CONSTRAINT products_status_check
  CHECK (status IN ('active', 'reserved', 'sold', 'inactive', 'deleted'));
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_price_check;
ALTER TABLE products ADD CONSTRAINT products_price_check CHECK (price BETWEEN 1 AND 100000000);

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
ALTER TABLE products ADD COLUMN IF NOT EXISTS search_text TEXT
  GENERATED ALWAYS AS (lower(name || ' ' || COALESCE(description, ''))) STORED;
CREATE INDEX IF NOT EXISTS idx_products_search ON products USING gin (search_text extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_active_new ON products (created_at DESC) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_cart_product ON cart_items (product_id);

ALTER TABLE cart_items ALTER COLUMN qty SET NOT NULL;
ALTER TABLE cart_items DROP CONSTRAINT IF EXISTS cart_items_qty_check;
ALTER TABLE cart_items ADD CONSTRAINT cart_items_qty_check CHECK (qty > 0);

-- ───────────────────────────────────────────────────────────────
-- 4. PESANAN
-- ───────────────────────────────────────────────────────────────
ALTER TABLE orders ALTER COLUMN total TYPE BIGINT;
ALTER TABLE orders ALTER COLUMN status SET NOT NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS buyer_phone TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS note TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_method TEXT NOT NULL DEFAULT 'meetup'
  CHECK (delivery_method IN ('meetup', 'delivery'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'cash'
  CHECK (payment_method IN ('cash', 'transfer'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancel_reason TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS idx_orders_open ON orders (status, status_updated_at)
  WHERE status IN ('pending', 'shipped');

-- ───────────────────────────────────────────────────────────────
-- 5. TABEL BARU
-- ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS favorites (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);
CREATE INDEX IF NOT EXISTS idx_favorites_product ON favorites (product_id);

-- Satu ulasan per pesanan selesai
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  buyer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  seller_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT CHECK (char_length(comment) <= 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reviews_seller ON reviews (seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_buyer ON reviews (buyer_id);

-- Satu percakapan per pasangan pengguna (user_a selalu id yang lebih kecil)
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_a, user_b),
  CHECK (user_a < user_b)
);
CREATE INDEX IF NOT EXISTS idx_conversations_b ON conversations (user_b);

CREATE TABLE IF NOT EXISTS messages (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages (conversation_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages (conversation_id, sender_id) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages (sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_product ON messages (product_id);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT,
  link TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, id DESC);

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES users(id) ON DELETE SET NULL,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 500),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (reporter_id, product_id)
);
CREATE INDEX IF NOT EXISTS idx_reports_product ON reports (product_id);

CREATE OR REPLACE VIEW seller_stats WITH (security_invoker = true) AS
SELECT u.id AS seller_id,
       (SELECT round(avg(r.rating), 1) FROM reviews r WHERE r.seller_id = u.id) AS rating_avg,
       (SELECT count(*) FROM reviews r WHERE r.seller_id = u.id) AS rating_count,
       (SELECT count(*) FROM orders o WHERE o.seller_id = u.id AND o.status = 'delivered') AS completed_orders
FROM users u;

-- ───────────────────────────────────────────────────────────────
-- 6. CHECKOUT ATOMIK
--    Stok, pesanan, notifikasi, dan keranjang berubah bersama atau tidak sama sekali.
--    Pesan error (P0001) ditampilkan apa adanya ke pengguna.
-- ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION checkout_cart(
  p_user_id UUID, p_product_ids UUID[], p_expected_total BIGINT, p_address TEXT,
  p_phone TEXT, p_delivery TEXT, p_payment TEXT, p_note TEXT
) RETURNS UUID[] LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_line RECORD;
  v_total BIGINT := 0;
  v_count INT := 0;
  v_ids UUID[];
BEGIN
  -- Kunci berurutan id supaya dua checkout bersamaan tidak deadlock
  PERFORM 1 FROM public.products WHERE id = ANY(p_product_ids) ORDER BY id FOR UPDATE;

  FOR v_line IN
    SELECT p.name, p.price, p.stock, p.status, p.seller_id, c.qty
    FROM public.cart_items c JOIN public.products p ON p.id = c.product_id
    WHERE c.user_id = p_user_id AND c.product_id = ANY(p_product_ids)
  LOOP
    IF v_line.seller_id IS NULL OR v_line.status <> 'active' OR v_line.stock < v_line.qty THEN
      RAISE EXCEPTION 'Stok "%" habis atau kurang. Perbarui keranjangmu.', v_line.name;
    END IF;
    IF v_line.seller_id = p_user_id THEN
      RAISE EXCEPTION '"%" adalah barang jualanmu sendiri.', v_line.name;
    END IF;
    v_total := v_total + v_line.price::BIGINT * v_line.qty;
    v_count := v_count + 1;
  END LOOP;

  IF v_count = 0 OR v_count <> (SELECT count(DISTINCT x) FROM unnest(p_product_ids) x) THEN
    RAISE EXCEPTION 'Isi keranjang sudah berubah. Muat ulang keranjang lalu coba lagi.';
  END IF;
  IF v_total <> p_expected_total THEN
    RAISE EXCEPTION 'Harga barang baru saja berubah. Periksa total terbaru sebelum memesan.';
  END IF;

  WITH created AS (
    INSERT INTO public.orders (user_id, seller_id, items, total, shipping_address, buyer_phone,
                               delivery_method, payment_method, note, status)
    SELECT p_user_id, p.seller_id,
           jsonb_agg(jsonb_build_object('productId', p.id, 'name', p.name, 'price', p.price,
                                        'qty', c.qty, 'image', p.images->>0) ORDER BY p.name),
           sum(p.price::BIGINT * c.qty), p_address, p_phone, p_delivery, p_payment, p_note, 'pending'
    FROM public.cart_items c JOIN public.products p ON p.id = c.product_id
    WHERE c.user_id = p_user_id AND c.product_id = ANY(p_product_ids)
    GROUP BY p.seller_id
    RETURNING id, seller_id
  ), notified AS (
    INSERT INTO public.notifications (user_id, title, body, link)
    SELECT seller_id, 'Pesanan baru', 'Ada pembeli yang memesan barangmu. Terima atau tolak dalam 3 hari.', '/seller'
    FROM created
  )
  SELECT array_agg(id) INTO v_ids FROM created;

  UPDATE public.products p
  SET stock = p.stock - c.qty,
      status = CASE WHEN p.stock - c.qty = 0 THEN 'sold' ELSE p.status END
  FROM public.cart_items c
  WHERE c.user_id = p_user_id AND c.product_id = p.id AND p.id = ANY(p_product_ids);

  DELETE FROM public.cart_items WHERE user_id = p_user_id AND product_id = ANY(p_product_ids);
  RETURN v_ids;
END;
$$;

-- ───────────────────────────────────────────────────────────────
-- 7. PERUBAHAN STATUS PESANAN
--    pending   ─accept(penjual)→ processed ─ship(penjual)→ shipped
--    pending   ─cancel(pembeli) / reject(penjual)→ cancelled
--    processed ─reject(penjual)→ cancelled
--    processed / shipped ─complete(pembeli)→ delivered
-- ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION apply_order_status(p_order_id UUID, p_status TEXT, p_reason TEXT)
RETURNS VOID LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_items JSONB;
BEGIN
  UPDATE public.orders
  SET status = p_status, status_updated_at = now(), cancel_reason = COALESCE(p_reason, cancel_reason)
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

CREATE OR REPLACE FUNCTION order_action(p_order_id UUID, p_actor UUID, p_is_admin BOOLEAN, p_action TEXT, p_reason TEXT)
RETURNS TEXT LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_order public.orders;
  v_by_seller BOOLEAN := p_action IN ('accept', 'reject', 'ship');
  v_to TEXT;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  -- Orang luar mendapat jawaban yang sama dengan pesanan yang tidak ada
  IF NOT FOUND OR NOT (p_is_admin OR p_actor IS NOT DISTINCT FROM v_order.user_id
                       OR p_actor IS NOT DISTINCT FROM v_order.seller_id) THEN
    RAISE EXCEPTION 'Pesanan tidak ditemukan.';
  END IF;
  IF NOT p_is_admin AND p_actor IS DISTINCT FROM (CASE WHEN v_by_seller THEN v_order.seller_id ELSE v_order.user_id END) THEN
    RAISE EXCEPTION 'Hanya % yang bisa melakukan ini.', CASE WHEN v_by_seller THEN 'penjual' ELSE 'pembeli' END;
  END IF;

  v_to := CASE
    WHEN p_action = 'accept'   AND v_order.status = 'pending' THEN 'processed'
    WHEN p_action = 'reject'   AND v_order.status IN ('pending', 'processed') THEN 'cancelled'
    WHEN p_action = 'ship'     AND v_order.status = 'processed' THEN 'shipped'
    WHEN p_action = 'cancel'   AND v_order.status = 'pending' THEN 'cancelled'
    WHEN p_action = 'complete' AND v_order.status IN ('processed', 'shipped') THEN 'delivered'
  END;
  IF v_to IS NULL THEN
    RAISE EXCEPTION 'Status pesanan sudah berubah. Muat ulang halaman.';
  END IF;

  PERFORM public.apply_order_status(p_order_id, v_to, p_reason);

  INSERT INTO public.notifications (user_id, title, body, link)
  SELECT x.uid,
         CASE p_action
           WHEN 'accept' THEN 'Pesanan diterima penjual'
           WHEN 'reject' THEN 'Pesanan dibatalkan penjual'
           WHEN 'ship' THEN 'Barang dikirim / siap COD'
           WHEN 'cancel' THEN 'Pesanan dibatalkan pembeli'
           ELSE 'Pesanan selesai' END,
         CASE WHEN v_to = 'cancelled' THEN COALESCE('Alasan: ' || p_reason, 'Stok barang sudah dikembalikan.')
              ELSE 'Pesanan #' || left(p_order_id::TEXT, 8) END,
         CASE WHEN v_by_seller THEN '/orders' ELSE '/seller' END
  FROM (SELECT CASE WHEN v_by_seller THEN v_order.user_id ELSE v_order.seller_id END AS uid) x
  WHERE x.uid IS NOT NULL;

  RETURN v_to;
END;
$$;

-- Pesanan yang didiamkan: 3 hari tanpa jawaban penjual → batal; 7 hari setelah dikirim → selesai.
-- Dipanggil backend saat daftar pesanan dibuka, jadi tidak perlu cron.
CREATE OR REPLACE FUNCTION settle_stale_orders()
RETURNS INT LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_order RECORD;
  v_to TEXT;
  v_n INT := 0;
BEGIN
  FOR v_order IN
    SELECT id, status, user_id, seller_id FROM public.orders
    WHERE (status = 'pending' AND status_updated_at < now() - interval '3 days')
       OR (status = 'shipped' AND status_updated_at < now() - interval '7 days')
    FOR UPDATE SKIP LOCKED LIMIT 100
  LOOP
    v_to := CASE v_order.status WHEN 'pending' THEN 'cancelled' ELSE 'delivered' END;
    PERFORM public.apply_order_status(v_order.id, v_to,
      CASE v_to WHEN 'cancelled' THEN 'Penjual tidak merespons dalam 3 hari' END);
    INSERT INTO public.notifications (user_id, title, body, link)
    SELECT uid,
           CASE v_to WHEN 'cancelled' THEN 'Pesanan dibatalkan otomatis' ELSE 'Pesanan selesai otomatis' END,
           CASE v_to WHEN 'cancelled' THEN 'Penjual tidak merespons dalam 3 hari.'
                     ELSE 'Tidak ada konfirmasi pembeli dalam 7 hari sejak dikirim.' END,
           link
    FROM (VALUES (v_order.user_id, '/orders'), (v_order.seller_id, '/seller')) AS t(uid, link)
    WHERE uid IS NOT NULL;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$$;

-- ───────────────────────────────────────────────────────────────
-- 8. CHAT
-- ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION list_conversations(p_user_id UUID)
RETURNS TABLE (id UUID, last_message_at TIMESTAMPTZ, partner_id UUID, partner_name TEXT,
               partner_avatar TEXT, last_body TEXT, last_sender UUID, unread BIGINT)
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT c.id, c.last_message_at, u.id, u.name, u.avatar, m.body, m.sender_id,
         (SELECT count(*) FROM public.messages x
          WHERE x.conversation_id = c.id AND x.sender_id <> p_user_id AND x.read_at IS NULL)
  FROM public.conversations c
  JOIN public.users u ON u.id = CASE WHEN c.user_a = p_user_id THEN c.user_b ELSE c.user_a END
  JOIN LATERAL (SELECT body, sender_id FROM public.messages
                WHERE conversation_id = c.id ORDER BY id DESC LIMIT 1) m ON true
  WHERE p_user_id IN (c.user_a, c.user_b)
  ORDER BY c.last_message_at DESC
  LIMIT 100;
$$;

CREATE OR REPLACE FUNCTION unread_counts(p_user_id UUID)
RETURNS JSONB LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'messages', (SELECT count(*) FROM public.messages m JOIN public.conversations c ON c.id = m.conversation_id
                 WHERE p_user_id IN (c.user_a, c.user_b) AND m.sender_id <> p_user_id AND m.read_at IS NULL),
    'notifications', (SELECT count(*) FROM public.notifications WHERE user_id = p_user_id AND read_at IS NULL));
$$;

-- Fungsi stok lama diganti checkout_cart / order_action
DROP FUNCTION IF EXISTS reserve_stock(UUID, INT);
DROP FUNCTION IF EXISTS release_stock(UUID, INT);

-- ───────────────────────────────────────────────────────────────
-- 9. HAK AKSES: semua data hanya lewat backend (service_role)
--    Anon key ada di browser, jadi anon/authenticated tidak diberi akses apa pun.
-- ───────────────────────────────────────────────────────────────
ALTER TABLE allowed_signups ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites       ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews         ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations   ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages        ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications   ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports         ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read products" ON products;

REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT  ALL ON ALL TABLES    IN SCHEMA public TO service_role;
GRANT  ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT  EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
