import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { httpError, requireUuid, unwrap } from '../utils/http.js';
import { PRODUCT_FIELDS } from './products.js';

const router = express.Router();
router.use(requireAuth);
router.param('productId', requireUuid);

router.get('/', async (req, res) => {
  const rows = unwrap(await supabase.from('favorites')
    .select(`product:products!inner(${PRODUCT_FIELDS})`)
    .eq('user_id', req.user.id).in('product.status', ['active', 'sold'])
    .order('created_at', { ascending: false }));
  res.json(rows.map(r => r.product));
});

router.put('/:productId', async (req, res) => {
  const { error } = await supabase.from('favorites')
    .upsert({ user_id: req.user.id, product_id: req.params.productId }, { onConflict: 'user_id,product_id', ignoreDuplicates: true });
  if (error?.code === '23503') throw httpError(404, 'Barang tidak ditemukan');
  if (error) throw error;
  res.json({ favorite: true });
});

router.delete('/:productId', async (req, res) => {
  unwrap(await supabase.from('favorites').delete()
    .eq('user_id', req.user.id).eq('product_id', req.params.productId));
  res.json({ favorite: false });
});

export default router;
