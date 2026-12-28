import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { formatOrder } from '../utils/json.js';

const router = express.Router();
router.use(requireAuth);

/*
 * Alur pesanan (1 order = 1 penjual):
 *
 *   pending ──accept (penjual)──▶ processed ──ship (penjual)──▶ shipped
 *      │                            │                             │
 *      │ cancel (pembeli)           │ reject (penjual)            │
 *      │ reject (penjual)           │                             │
 *      ▼                            ▼                             │
 *   cancelled ◀─────────────────────┘                             │
 *                                                                 │
 *   processed / shipped ──complete (pembeli)──▶ delivered ◀───────┘
 *
 * Stok produk:
 *   checkout → stok dikurangi (stok 0 = status 'sold'/habis)
 *   cancelled → stok dikembalikan
 */
const ACTIONS = {
  accept:   { from: ['pending'],              to: 'processed', actor: 'seller' },
  reject:   { from: ['pending', 'processed'], to: 'cancelled', actor: 'seller' },
  ship:     { from: ['processed'],            to: 'shipped',   actor: 'seller' },
  cancel:   { from: ['pending'],              to: 'cancelled', actor: 'buyer'  },
  complete: { from: ['processed', 'shipped'], to: 'delivered', actor: 'buyer'  },
};

// Ambil / kembalikan stok lewat fungsi atomik di database (lihat db/003_stok_barang.sql)
const reserveStock = async (productId, qty) => {
  const { data, error } = await supabase.rpc('reserve_stock', { p_product_id: productId, p_qty: qty });
  if (error) throw error;
  return data === true;
};

const releaseStock = async (items) => {
  for (const { productId, qty } of items) {
    if (!productId) continue;
    const { error } = await supabase.rpc('release_stock', { p_product_id: productId, p_qty: qty || 1 });
    if (error) console.error('release_stock gagal', productId, error.message);
  }
};

// Lengkapi order dengan nama & email pembeli dan penjual (untuk saling menghubungi)
const withParties = async (orders) => {
  const list = orders.map(formatOrder);
  const ids = [...new Set(list.flatMap(o => [o.user_id, o.seller_id]).filter(Boolean))];
  if (ids.length === 0) return list;

  const { data: users } = await supabase
    .from('users')
    .select('id, name, email, avatar')
    .in('id', ids);

  const byId = new Map((users || []).map(u => [u.id, u]));
  return list.map(o => ({
    ...o,
    buyer: byId.get(o.user_id) || null,
    seller: byId.get(o.seller_id) || null,
  }));
};

const listOrders = (column) => async (req, res) => {
  try {
    let query = supabase.from('orders').select('*').order('created_at', { ascending: false });
    if (column) query = query.eq(column, req.user.id);

    const { data, error } = await query;
    if (error) throw error;
    res.json(await withParties(data));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /orders/my — pesanan saya sebagai pembeli
router.get('/my', listOrders('user_id'));

// GET /orders/seller — pesanan masuk untuk barang yang saya jual
router.get('/seller', listOrders('seller_id'));

// GET /orders/all — admin
router.get('/all', (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Akses ditolak' });
  next();
}, listOrders(null));

// POST /orders — checkout seluruh isi keranjang
router.post('/', async (req, res) => {
  const shippingAddress = String(req.body.shippingAddress || '').trim();
  if (!shippingAddress) {
    return res.status(400).json({ message: 'Isi alamat / titik COD dan kontak yang bisa dihubungi' });
  }

  try {
    // 1. Keranjang & harga diambil dari database, bukan dari browser
    const { data: cartRows, error: cartErr } = await supabase
      .from('cart_items')
      .select('product_id, qty')
      .eq('user_id', req.user.id);
    if (cartErr) throw cartErr;
    if (cartRows.length === 0) return res.status(400).json({ message: 'Keranjang kosong' });

    const ids = cartRows.map(r => r.product_id);
    const { data: products, error: pErr } = await supabase
      .from('products')
      .select('id, name, price, seller_id, seller_name, status, stock')
      .in('id', ids);
    if (pErr) throw pErr;

    const byId = new Map(products.map(p => [p.id, p]));
    const lines = cartRows
      .filter(r => byId.has(r.product_id))
      .map(r => ({ product: byId.get(r.product_id), qty: Math.max(1, r.qty || 1) }));

    const unavailable = lines.filter(({ product, qty }) =>
      product.status !== 'active' || product.seller_id === req.user.id || product.stock < qty);
    if (unavailable.length > 0 || lines.length !== ids.length) {
      return res.status(409).json({
        message: 'Ada barang di keranjang yang stoknya habis atau kurang. Perbarui keranjang lalu checkout lagi.',
        unavailable: unavailable.map(l => l.product.id),
      });
    }

    // 2. Ambil stok satu per satu secara atomik (cegah stok terakhir dibeli 2 orang bersamaan)
    const taken = [];
    for (const { product, qty } of lines) {
      if (await reserveStock(product.id, qty)) {
        taken.push({ productId: product.id, qty });
      } else {
        await releaseStock(taken);
        return res.status(409).json({ message: `Stok "${product.name}" baru saja habis atau berkurang. Perbarui keranjang.` });
      }
    }

    // 3. Pecah jadi satu pesanan per penjual
    const bySeller = new Map();
    for (const line of lines) {
      const sellerId = line.product.seller_id;
      if (!bySeller.has(sellerId)) bySeller.set(sellerId, []);
      bySeller.get(sellerId).push(line);
    }

    const newOrders = [...bySeller.entries()].map(([sellerId, sellerLines]) => ({
      user_id: req.user.id,
      seller_id: sellerId,
      items: sellerLines.map(({ product, qty }) => ({ productId: product.id, name: product.name, price: product.price, qty })),
      total: sellerLines.reduce((sum, { product, qty }) => sum + product.price * qty, 0),
      shipping_address: shippingAddress,
      status: 'pending',
    }));

    const { data: created, error: oErr } = await supabase.from('orders').insert(newOrders).select('id');
    if (oErr) {
      await releaseStock(taken);
      throw oErr;
    }

    // 4. Barang yang sudah dipesan keluar dari keranjang
    await supabase.from('cart_items').delete().eq('user_id', req.user.id).in('product_id', ids);

    res.status(201).json({
      orderIds: created.map(o => o.id),
      message: created.length > 1
        ? `Pesanan dibuat untuk ${created.length} penjual`
        : 'Pesanan dibuat',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /orders/:id/action — { action: accept | reject | ship | cancel | complete }
router.put('/:id/action', async (req, res) => {
  const rule = ACTIONS[req.body.action];
  if (!rule) return res.status(400).json({ message: 'Aksi tidak dikenal' });

  try {
    const { data: row } = await supabase.from('orders').select('*').eq('id', req.params.id).single();
    if (!row) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    const order = formatOrder(row);

    const isAdmin = req.user.role === 'admin';
    const actorId = rule.actor === 'seller' ? order.seller_id : order.user_id;
    if (!isAdmin && actorId !== req.user.id) {
      return res.status(403).json({
        message: rule.actor === 'seller' ? 'Hanya penjual yang bisa melakukan ini' : 'Hanya pembeli yang bisa melakukan ini',
      });
    }

    if (!rule.from.includes(order.status)) {
      return res.status(409).json({ message: `Pesanan berstatus "${order.status}" tidak bisa di-${req.body.action}` });
    }

    // Update bersyarat status lama, supaya dua aksi bersamaan tidak saling menimpa
    const { data: updated, error } = await supabase
      .from('orders')
      .update({ status: rule.to })
      .eq('id', order.id)
      .eq('status', order.status)
      .select('id');
    if (error) throw error;
    if (updated.length === 0) {
      return res.status(409).json({ message: 'Status pesanan baru saja berubah. Muat ulang halaman.' });
    }

    if (rule.to === 'cancelled') {
      await releaseStock(order.items);
    }

    res.json({ message: 'Status pesanan diperbarui', status: rule.to });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
