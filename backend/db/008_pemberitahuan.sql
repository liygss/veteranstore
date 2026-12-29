-- ═══════════════════════════════════════════════════════════════
-- MIGRATION 008: notifikasi HP/laptop, email transaksi, dan pengingat batas waktu
-- Jalankan SETELAH 007_kurir.sql. Aman dijalankan ulang.
--
-- Tabel notifications sekaligus menjadi antrean kirim: backend mengambil baris yang belum
-- terkirim lewat claim_deliveries(), mengirim push + email, lalu mengisi delivered_at.
-- ═══════════════════════════════════════════════════════════════
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'delivered_at') THEN
    ALTER TABLE public.notifications ADD COLUMN claimed_at TIMESTAMPTZ, ADD COLUMN delivered_at TIMESTAMPTZ,
      ADD COLUMN attempts SMALLINT NOT NULL DEFAULT 0;
    UPDATE public.notifications SET delivered_at = now(); -- notifikasi lama tidak perlu dikirim
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_notifications_undelivered ON notifications (id) WHERE delivered_at IS NULL;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS reminded_for TEXT; -- tahap terakhir yang sudah diingatkan

-- Satu baris per browser yang mengizinkan notifikasi
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint TEXT PRIMARY KEY CHECK (char_length(endpoint) <= 1000),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_push_user ON push_subscriptions (user_id);

-- Ambil antrean. Dua server tidak mengambil baris yang sama; yang gagal dicoba lagi setelah 5 menit, maksimal 3 kali.
CREATE OR REPLACE FUNCTION claim_deliveries()
RETURNS TABLE (id BIGINT, user_id UUID, title TEXT, body TEXT, link TEXT, attempts SMALLINT, name TEXT, email TEXT)
LANGUAGE sql SET search_path = '' AS $$
  WITH picked AS (
    SELECT n.id FROM public.notifications n
    WHERE n.delivered_at IS NULL AND n.attempts < 3 AND n.created_at > now() - interval '1 day'
      AND (n.claimed_at IS NULL OR n.claimed_at < now() - interval '5 minutes')
    ORDER BY n.id LIMIT 50 FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.notifications n SET claimed_at = now(), attempts = n.attempts + 1
    FROM picked WHERE n.id = picked.id
    RETURNING n.id, n.user_id, n.title, n.body, n.link, n.attempts
  )
  SELECT c.id, c.user_id, c.title, c.body, c.link, c.attempts, u.name, u.email
  FROM claimed c JOIN public.users u ON u.id = c.user_id ORDER BY c.id;
$$;

-- order_action hanya mengabari pihak lawan. Untuk awal dan akhir transaksi, pelakunya juga
-- mendapat catatan, sehingga pembeli DAN penjual sama-sama menerima email.
CREATE OR REPLACE FUNCTION notify_actor()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  INSERT INTO public.notifications (user_id, title, body, link) VALUES (NEW.actor_id,
    CASE NEW.event WHEN 'created' THEN 'Pesananmu sudah dibuat' WHEN 'complete' THEN 'Pesananmu selesai'
                   ELSE 'Kamu membatalkan pesanan' END,
    CASE NEW.event WHEN 'created' THEN 'Menunggu penjual menerima, paling lama 3 hari.'
                   WHEN 'complete' THEN 'Terima kasih. Beri ulasan supaya pembeli lain terbantu.'
                   ELSE COALESCE(NEW.note, 'Stok barang sudah dikembalikan.') END,
    '/orders/' || NEW.order_id);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS order_events_notify_actor ON order_events;
CREATE TRIGGER order_events_notify_actor AFTER INSERT ON order_events
  FOR EACH ROW WHEN (NEW.actor_id IS NOT NULL AND NEW.event IN ('created', 'complete', 'cancel', 'reject'))
  EXECUTE FUNCTION notify_actor();

-- Ingatkan sekali per tahap setelah 2 hari, satu hari sebelum settle_stale_orders bertindak
CREATE OR REPLACE FUNCTION remind_orders()
RETURNS INT LANGUAGE sql SET search_path = '' AS $$
  WITH due AS (
    SELECT o.id, d.phase FROM public.orders o CROSS JOIN LATERAL (
      SELECT CASE
        WHEN o.status = 'pending' AND o.status_updated_at < now() - interval '2 days' THEN 'pending'
        WHEN o.status = 'processed' AND o.payment_method = 'transfer' AND o.delivery_method <> 'meetup'
             AND o.payment_status = 'unpaid' AND o.status_updated_at < now() - interval '2 days' THEN 'unpaid'
        WHEN o.status IN ('processed', 'shipped') AND o.payment_status = 'submitted'
             AND o.payment_updated_at < now() - interval '2 days' THEN 'submitted'
      END AS phase) d
    WHERE o.status IN ('pending', 'processed', 'shipped') AND d.phase IS NOT NULL AND o.reminded_for IS DISTINCT FROM d.phase
    LIMIT 100 FOR UPDATE OF o SKIP LOCKED
  ), marked AS (
    UPDATE public.orders o SET reminded_for = due.phase FROM due WHERE o.id = due.id
    RETURNING o.id, o.user_id, o.seller_id, due.phase
  ), sent AS (
    INSERT INTO public.notifications (user_id, title, body, link)
    SELECT CASE phase WHEN 'unpaid' THEN user_id ELSE seller_id END,
           CASE phase WHEN 'pending' THEN 'Pesanan belum kamu jawab'
                      WHEN 'unpaid' THEN 'Pesananmu belum dibayar' ELSE 'Bukti transfer belum kamu cek' END,
           CASE phase WHEN 'pending' THEN 'Sisa kurang dari 1 hari. Setelah itu pesanan batal otomatis.'
                      WHEN 'unpaid' THEN 'Sisa kurang dari 1 hari. Setelah itu pesanan batal otomatis.'
                      ELSE 'Sisa kurang dari 1 hari. Setelah itu pesanan diteruskan ke admin.' END,
           '/orders/' || id
    FROM marked WHERE CASE phase WHEN 'unpaid' THEN user_id ELSE seller_id END IS NOT NULL
    RETURNING 1
  )
  SELECT count(*)::INT FROM sent;
$$;

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON push_subscriptions FROM anon, authenticated;
GRANT ALL ON push_subscriptions TO service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
