import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { formatProduct, toArray } from '../utils/json.js';
import { storeImages, removeImages } from '../utils/images.js';

const router = express.Router();

const MAX_IMAGES = 5;
const MAX_STOCK = 999;
const OPEN_ORDER_STATUSES = ['pending', 'processed', 'shipped'];

// Status mengikuti stok & pilihan tampil/sembunyi penjual: stok 0 = 'sold' (habis)
const resolveStatus = (visibility, stock) => {
  if (visibility === 'inactive') return 'inactive';
  return stock > 0 ? 'active' : 'sold';
};

// Validasi & ambil field yang boleh diisi user. Mengembalikan { data } atau { error }.
const pickProductFields = (body, { partial = false } = {}) => {
  const data = {};
  const has = (k) => body[k] !== undefined;

  if (!partial || has('name')) {
    const name = String(body.name || '').trim();
    if (!name) return { error: 'Nama barang wajib diisi' };
    data.name = name.slice(0, 120);
  }
  if (!partial || has('price')) {
    const price = Number(body.price);
    if (!Number.isInteger(price) || price <= 0) return { error: 'Harga harus angka lebih dari 0' };
    data.price = price;
  }
  if (!partial || has('images')) {
    const images = Array.isArray(body.images) ? body.images.filter(i => typeof i === 'string') : [];
    if (images.length === 0) return { error: 'Minimal 1 foto barang' };
    if (images.length > MAX_IMAGES) return { error: `Maksimal ${MAX_IMAGES} foto` };
    data.images = images;
  }
  if (!partial || has('stock')) {
    const stock = body.stock === undefined && !partial ? 1 : Number(body.stock);
    const min = partial ? 0 : 1;
    if (!Number.isInteger(stock) || stock < min || stock > MAX_STOCK) {
      return { error: `Stok harus angka ${min}–${MAX_STOCK}` };
    }
    data.stock = stock;
  }
  for (const k of ['description', 'category', 'size', 'condition']) {
    if (has(k)) data[k] = body[k] == null ? null : String(body[k]).trim();
  }
  return { data };
};

const canManage = (user, product) => user.role === 'admin' || product.seller_id === user.id;

// GET /products — katalog publik: hanya barang yang masih bisa dibeli
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data.map(formatProduct));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /products/mine — semua barang milik user login (termasuk dipesan/terjual/nonaktif)
router.get('/mine', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('seller_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data.map(formatProduct));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /products/:id — detail; barang dipesan/terjual tetap bisa dilihat
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }
    res.json(formatProduct(data));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /products — pasang barang; penjual = user yang login
router.post('/', requireAuth, async (req, res) => {
  const { data: fields, error: invalid } = pickProductFields(req.body);
  if (invalid) return res.status(400).json({ message: invalid });

  let uploaded = [];
  try {
    const stored = await storeImages(fields.images, req.user.id);
    uploaded = stored.uploaded;
    fields.images = stored.images;

    const { data, error } = await supabase
      .from('products')
      .insert({
        ...fields,
        condition: fields.condition || 'Baik',
        seller_id: req.user.id,
        seller_name: req.user.name || null,
        status: 'active' // stok minimal 1 saat dipasang
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(formatProduct(data));
  } catch (err) {
    await removeImages(uploaded);
    res.status(err.status || 500).json({ message: err.message });
  }
});

// PUT /products/:id — edit barang sendiri: data, stok, atau tampil/sembunyikan
router.put('/:id', requireAuth, async (req, res) => {
  let uploaded = [];
  try {
    const { data: product } = await supabase
      .from('products')
      .select('id, seller_id, status, stock, images')
      .eq('id', req.params.id)
      .single();

    if (!product) return res.status(404).json({ message: 'Produk tidak ditemukan' });
    if (!canManage(req.user, product)) return res.status(403).json({ message: 'Ini bukan barangmu' });

    const { data: fields, error: invalid } = pickProductFields(req.body, { partial: true });
    if (invalid) return res.status(400).json({ message: invalid });

    if (req.body.status !== undefined && !['active', 'inactive'].includes(req.body.status)) {
      return res.status(400).json({ message: 'Status hanya boleh active atau inactive' });
    }

    if (req.body.status !== undefined || fields.stock !== undefined) {
      const visibility = req.body.status ?? (product.status === 'inactive' ? 'inactive' : 'active');
      fields.status = resolveStatus(visibility, fields.stock ?? product.stock);
    }

    const oldImages = toArray(product.images);
    if (fields.images) {
      const stored = await storeImages(fields.images, product.seller_id || req.user.id, oldImages);
      uploaded = stored.uploaded;
      fields.images = stored.images;
    }

    const { data, error } = await supabase
      .from('products')
      .update(fields)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    uploaded = []; // sudah dipakai produk, jangan dihapus di catch
    if (fields.images) await removeImages(oldImages.filter(u => !fields.images.includes(u)));
    res.json(formatProduct(data));
  } catch (err) {
    await removeImages(uploaded);
    res.status(err.status || 500).json({ message: err.message });
  }
});

// DELETE /products/:id — hapus barang sendiri (tidak bisa jika masih ada pesanan berjalan)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { data: product } = await supabase
      .from('products')
      .select('id, seller_id, status, images')
      .eq('id', req.params.id)
      .single();

    if (!product) return res.status(404).json({ message: 'Produk tidak ditemukan' });
    if (!canManage(req.user, product)) return res.status(403).json({ message: 'Ini bukan barangmu' });

    const { data: openOrders, error: oErr } = await supabase
      .from('orders')
      .select('id')
      .in('status', OPEN_ORDER_STATUSES)
      .filter('items', 'cs', JSON.stringify([{ productId: product.id }]));
    if (oErr) throw oErr;
    if (openOrders.length > 0) {
      return res.status(409).json({
        message: 'Masih ada pesanan berjalan untuk barang ini. Selesaikan atau batalkan dulu, atau sembunyikan barangnya.',
      });
    }

    const { error } = await supabase.from('products').delete().eq('id', req.params.id);
    if (error) throw error;
    await removeImages(toArray(product.images));
    res.json({ message: 'Produk dihapus' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
