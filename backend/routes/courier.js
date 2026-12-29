import express from 'express';
import supabase from '../db/connection.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { httpError, text, unwrap } from '../utils/http.js';
import { ORDER_FIELDS } from './orders.js';

const router = express.Router();
const MAX_ZONES = 20;
const MAX_FEE = 1_000_000;

// GET /courier — { is_open, note, zones: [{ name, fee }] } untuk pilihan di checkout
router.get('/', async (req, res) => {
  res.json(unwrap(await supabase.from('courier_settings').select('is_open, note, zones').single()));
});

router.use(requireAuth, requireAdmin);

// GET /courier/jobs — barang yang perlu dijemput atau sedang diantar, terlama lebih dulu
router.get('/jobs', async (req, res) => {
  const [jobs, stats] = await Promise.all([
    supabase.from('orders').select(ORDER_FIELDS)
      .eq('delivery_method', 'courier').eq('payment_status', 'paid').in('status', ['processed', 'shipped'])
      .is('courier_delivered_at', null).order('payment_updated_at').limit(200),
    supabase.rpc('courier_stats'),
  ]).then(results => results.map(unwrap));
  res.json({ jobs, stats });
});

// PUT /courier — { is_open?, note?, zones? }. Pesanan lama tidak berubah karena tarifnya sudah dicatat.
router.put('/', async (req, res) => {
  const { is_open: isOpen, note, zones } = req.body || {};
  const changes = {};
  if (isOpen !== undefined) changes.is_open = isOpen === true;
  if (note !== undefined) changes.note = text(note, 200) || null;
  if (zones !== undefined) {
    if (!Array.isArray(zones) || zones.length === 0 || zones.length > MAX_ZONES) throw httpError(400, `Isi 1 sampai ${MAX_ZONES} zona`);
    changes.zones = zones.map(z => ({ name: text(z?.name, 60), fee: Number(z?.fee) }));
    if (changes.zones.some(z => !z.name)) throw httpError(400, 'Nama zona wajib diisi');
    if (changes.zones.some(z => !Number.isInteger(z.fee) || z.fee < 0 || z.fee > MAX_FEE)) throw httpError(400, 'Tarif harus antara Rp0 dan Rp1.000.000');
    if (new Set(changes.zones.map(z => z.name.toLowerCase())).size < zones.length) throw httpError(400, 'Nama zona tidak boleh sama');
  }
  if (Object.keys(changes).length === 0) throw httpError(400, 'Tidak ada perubahan');
  res.json(unwrap(await supabase.from('courier_settings').update(changes).eq('id', true).select('is_open, note, zones').single()));
});

export default router;
