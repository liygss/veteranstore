import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { pushKey } from '../utils/deliver.js';
import { httpError, text, unwrap } from '../utils/http.js';

const router = express.Router();

// Server mengirim permintaan ke alamat ini, jadi hanya layanan push resmi milik browser yang diterima
const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
const isPushEndpoint = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.port && PUSH_HOSTS.test(url.hostname);
  } catch {
    return false;
  }
};

router.get('/key', (req, res) => res.json({ key: pushKey }));

router.use(requireAuth);

// POST /push — PushSubscription.toJSON(). Browser yang ganti akun dipindahkan ke akun terbaru.
router.post('/', async (req, res) => {
  const { endpoint, keys } = req.body || {};
  const p256dh = text(keys?.p256dh, 200);
  const auth = text(keys?.auth, 100);
  if (typeof endpoint !== 'string' || endpoint.length > 1000 || !isPushEndpoint(endpoint) || !p256dh || !auth) {
    throw httpError(400, 'Browser ini tidak didukung untuk notifikasi');
  }
  unwrap(await supabase.from('push_subscriptions').upsert({ endpoint, p256dh, auth, user_id: req.user.id }, { onConflict: 'endpoint' }));
  res.status(201).json({ message: 'Notifikasi aktif' });
});

// DELETE /push — { endpoint }
router.delete('/', async (req, res) => {
  unwrap(await supabase.from('push_subscriptions').delete()
    .eq('endpoint', text(req.body?.endpoint, 1000)).eq('user_id', req.user.id));
  res.json({ message: 'Notifikasi dimatikan' });
});

export default router;
