import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { formatProduct } from '../utils/json.js';

const router = express.Router();

// Semua endpoint keranjang hanya untuk keranjang milik user yang login
router.use(requireAuth);

// GET /cart — isi keranjang beserta data produknya (termasuk yang sudah tidak tersedia)
router.get('/', async (req, res) => {
  try {
    const { data: rows, error } = await supabase
      .from('cart_items')
      .select('product_id, qty')
      .eq('user_id', req.user.id);

    if (error) throw error;
    if (rows.length === 0) return res.json([]);

    const { data: products, error: pErr } = await supabase
      .from('products')
      .select('*')
      .in('id', rows.map(r => r.product_id));

    if (pErr) throw pErr;

    const byId = new Map(products.map(p => [p.id, formatProduct(p)]));
    res.json(
      rows
        .filter(r => byId.has(r.product_id))
        .map(r => ({ product_id: r.product_id, qty: r.qty || 1, product: byId.get(r.product_id) }))
    );
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const parseQty = (value) => {
  const qty = Number(value);
  return Number.isInteger(qty) && qty >= 1 ? qty : null;
};

// Cek barang boleh dibeli user ini dengan jumlah qty. Mengembalikan pesan error atau null.
const checkPurchasable = (product, userId, qty) => {
  if (!product) return [404, 'Barang tidak ditemukan'];
  if (product.seller_id === userId) return [400, 'Ini barang jualanmu sendiri'];
  if (product.status !== 'active' || product.stock < 1) return [409, 'Stok barang habis atau tidak tersedia'];
  if (qty > product.stock) return [409, `Stok tersisa ${product.stock}`];
  return null;
};

const getProduct = async (id) => {
  const { data } = await supabase
    .from('products')
    .select('id, seller_id, status, stock')
    .eq('id', id)
    .single();
  return data;
};

const saveQty = (userId, productId, qty) => supabase
  .from('cart_items')
  .upsert({ user_id: userId, product_id: productId, qty }, { onConflict: 'user_id,product_id' });

// POST /cart — { productId, qty } tambah ke keranjang (dijumlahkan dengan yang sudah ada)
router.post('/', async (req, res) => {
  const { productId } = req.body;
  const qty = parseQty(req.body.qty ?? 1);
  if (!qty) return res.status(400).json({ message: 'Jumlah tidak valid' });

  try {
    const product = await getProduct(productId);
    const { data: existing } = await supabase
      .from('cart_items')
      .select('qty')
      .eq('user_id', req.user.id)
      .eq('product_id', productId);

    const newQty = (existing?.[0]?.qty || 0) + qty;
    const problem = checkPurchasable(product, req.user.id, newQty);
    if (problem) return res.status(problem[0]).json({ message: problem[1] });

    const { error } = await saveQty(req.user.id, productId, newQty);
    if (error) throw error;
    res.json({ message: 'Ditambahkan ke keranjang', qty: newQty });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /cart/:productId — { qty } ubah jumlah
router.put('/:productId', async (req, res) => {
  const qty = parseQty(req.body.qty);
  if (!qty) return res.status(400).json({ message: 'Jumlah minimal 1' });

  try {
    const product = await getProduct(req.params.productId);
    const problem = checkPurchasable(product, req.user.id, qty);
    if (problem) return res.status(problem[0]).json({ message: problem[1] });

    const { error } = await saveQty(req.user.id, req.params.productId, qty);
    if (error) throw error;
    res.json({ message: 'Jumlah diperbarui', qty });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /cart/:productId — hapus satu barang
router.delete('/:productId', async (req, res) => {
  try {
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', req.user.id)
      .eq('product_id', req.params.productId);

    if (error) throw error;
    res.json({ message: 'Barang dihapus dari keranjang' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /cart — kosongkan keranjang
router.delete('/', async (req, res) => {
  try {
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', req.user.id);

    if (error) throw error;
    res.json({ message: 'Keranjang dikosongkan' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
