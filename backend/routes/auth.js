import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { httpError, normalizePhone, text, unwrap } from '../utils/http.js';
import { removeImages, storeImages } from '../utils/images.js';

// Daftar, masuk, dan keluar ditangani Supabase Auth langsung dari browser
// supaya sesi diperbarui otomatis. Backend hanya memverifikasi token-nya.
const router = express.Router();

// POST /auth/check-email — beri tahu lebih awal jika bukan email mahasiswa UPN.
// Penegakan sebenarnya ada di trigger database (db/005_marketplace.sql).
router.post('/check-email', async (req, res) => {
  const allowed = unwrap(await supabase.rpc('is_email_allowed', { p_email: text(req.body?.email, 254) }));
  res.json({ allowed });
});

const publicFields = ({
  id, name, email, role, avatar, phone, faculty, bio, payment_info, pickup_address, self_delivery, delivery_fee, created_at,
}) => ({
  id, name, email, role, avatar, phone, faculty, bio, payment_info, pickup_address, self_delivery, delivery_fee, created_at,
});

router.get('/me', requireAuth, (req, res) => res.json({ user: publicFields(req.user) }));

// PUT /auth/me — { name, phone, faculty, bio, payment_info, pickup_address, self_delivery, delivery_fee, avatar? (data URL) }
router.put('/me', requireAuth, async (req, res) => {
  const body = req.body || {};
  const changes = {};

  if (body.name !== undefined) {
    changes.name = text(body.name, 80);
    if (!changes.name) throw httpError(400, 'Nama wajib diisi');
  }
  if (body.phone !== undefined) {
    changes.phone = body.phone ? normalizePhone(body.phone) : null;
    if (body.phone && !changes.phone) throw httpError(400, 'Nomor WhatsApp tidak valid. Contoh: 081234567890');
  }
  if (body.faculty !== undefined) changes.faculty = text(body.faculty, 80) || null;
  if (body.bio !== undefined) changes.bio = text(body.bio, 300) || null;
  if (body.pickup_address !== undefined) changes.pickup_address = text(body.pickup_address, 300) || null;
  if (body.self_delivery !== undefined) changes.self_delivery = body.self_delivery === true;
  if (body.delivery_fee !== undefined) {
    changes.delivery_fee = Number(body.delivery_fee);
    if (!Number.isInteger(changes.delivery_fee) || changes.delivery_fee < 0 || changes.delivery_fee > 1_000_000) {
      throw httpError(400, 'Ongkir harus antara Rp0 dan Rp1.000.000');
    }
  }
  if (body.payment_info !== undefined) changes.payment_info = text(body.payment_info, 300) || null;

  const replaceAvatar = typeof body.avatar === 'string' && body.avatar !== req.user.avatar;
  if (replaceAvatar) {
    const { images } = await storeImages([body.avatar], req.user.id);
    changes.avatar = images[0];
  }
  if (Object.keys(changes).length === 0) return res.json({ user: publicFields(req.user) });

  const { data, error } = await supabase.from('users').update(changes).eq('id', req.user.id).select().single();
  if (error) {
    if (replaceAvatar) await removeImages([changes.avatar], req.user.id);
    throw error;
  }
  if (replaceAvatar) await removeImages([req.user.avatar], req.user.id);
  res.json({ user: publicFields(data) });
});

export default router;
