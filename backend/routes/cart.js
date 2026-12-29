import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { httpError, isUuid, requireUuid, unwrap } from '../utils/http.js';
import { dealPrices } from './offers.js';
import { PRODUCT_FIELDS } from './products.js';

const router = express.Router();
router.use(requireAuth);
router.param('productId', requireUuid);

// GET /cart — termasuk barang yang sudah tidak tersedia, supaya pembeli tahu
router.get('/', async (req, res) => {
  const [rows, deals] = await Promise.all([
    supabase.from('cart_items').select(`product_id, qty, product:products!inner(${PRODUCT_FIELDS})`)
      .eq('user_id', req.user.id).order('product_id').then(unwrap),
    dealPrices(req.user.id),
  ]);
  // price = yang dibayar: harga tawaran yang disetujui, kalau ada dan lebih murah
  res.json(rows.map(r => ({ ...r, price: Math.min(r.product.price, deals.get(r.product_id) ?? Infinity) })));
});

const saveQty = async (userId, productId, qty) => {
  const product = unwrap(await supabase.from('products')
    .select('seller_id, status, stock').eq('id', productId).maybeSingle());
  if (!product || product.status === 'deleted') throw httpError(404, 'Barang tidak ditemukan');
  if (product.seller_id === userId) throw httpError(400, 'Ini barang jualanmu sendiri');
  if (product.status !== 'active') throw httpError(409, 'Stok barang habis atau tidak tersedia');
  if (qty > product.stock) throw httpError(409, `Stok tersisa ${product.stock}`);
  unwrap(await supabase.from('cart_items')
    .upsert({ user_id: userId, product_id: productId, qty }, { onConflict: 'user_id,product_id' }));
};

const parseQty = (value) => {
  const qty = Number(value);
  if (!Number.isInteger(qty) || qty < 1) throw httpError(400, 'Jumlah tidak valid');
  return qty;
};

// POST /cart — { productId, qty } dijumlahkan dengan yang sudah ada di keranjang
router.post('/', async (req, res) => {
  const { productId } = req.body || {};
  if (!isUuid(productId)) throw httpError(404, 'Barang tidak ditemukan');
  const add = parseQty(req.body.qty ?? 1);
  const existing = unwrap(await supabase.from('cart_items').select('qty')
    .eq('user_id', req.user.id).eq('product_id', productId).maybeSingle());
  const qty = (existing?.qty || 0) + add;
  await saveQty(req.user.id, productId, qty);
  res.json({ qty });
});

// PUT /cart/:productId — { qty } ganti jumlah
router.put('/:productId', async (req, res) => {
  const qty = parseQty(req.body?.qty);
  await saveQty(req.user.id, req.params.productId, qty);
  res.json({ qty });
});

router.delete('/:productId', async (req, res) => {
  unwrap(await supabase.from('cart_items').delete()
    .eq('user_id', req.user.id).eq('product_id', req.params.productId));
  res.json({ message: 'Barang dihapus dari keranjang' });
});

export default router;
