import express from 'express';
import supabase from '../db/connection.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { httpError, requireUuid, unwrap } from '../utils/http.js';
import { listOrders } from './orders.js';
import { PRODUCT_FIELDS } from './products.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);
router.param('id', requireUuid);

router.get('/users', async (req, res) => {
  res.json(unwrap(await supabase.from('users')
    .select('id, name, email, role, faculty, suspended_at, created_at')
    .order('created_at', { ascending: false }).limit(500)));
});

// PUT /admin/users/:id/suspend — { suspended }. Barang pengguna ikut disembunyikan.
router.put('/users/:id/suspend', async (req, res) => {
  const suspended = req.body?.suspended === true;
  const user = unwrap(await supabase.from('users').select('id, role').eq('id', req.params.id).maybeSingle());
  if (!user) throw httpError(404, 'Pengguna tidak ditemukan');
  if (user.role === 'admin') throw httpError(400, 'Akun admin tidak bisa dinonaktifkan dari sini');

  unwrap(await supabase.from('users')
    .update({ suspended_at: suspended ? new Date().toISOString() : null }).eq('id', user.id));
  if (suspended) {
    unwrap(await supabase.from('products').update({ status: 'inactive' })
      .eq('seller_id', user.id).in('status', ['active', 'sold']));
  }
  res.json({ suspended });
});

router.get('/orders', async (req, res) => res.json(await listOrders()));

router.get('/products', async (req, res) => {
  res.json(unwrap(await supabase.from('products').select(PRODUCT_FIELDS)
    .neq('status', 'deleted').order('created_at', { ascending: false }).limit(500)));
});

router.get('/reports', async (req, res) => {
  res.json(unwrap(await supabase.from('reports')
    .select('id, reason, status, created_at, reporter:users!reports_reporter_id_fkey(name), product:products(id, name, images, status, seller_id, seller:users!products_seller_id_fkey(name))')
    .eq('status', 'open').order('created_at', { ascending: false }).limit(200)));
});

router.put('/reports/:id/resolve', async (req, res) => {
  unwrap(await supabase.from('reports').update({ status: 'resolved' }).eq('id', req.params.id));
  res.json({ message: 'Laporan ditutup' });
});

export default router;
