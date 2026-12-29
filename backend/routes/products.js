import express from 'express';
import supabase from '../db/connection.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { CATEGORIES, CONDITIONS } from '../utils/constants.js';
import { httpError, intInRange, requireUuid, text, unwrap } from '../utils/http.js';
import { removeImages, storeImages } from '../utils/images.js';
import { findOffer } from './offers.js';

const router = express.Router();
router.param('id', requireUuid);

const MAX_IMAGES = 5;
const MAX_STOCK = 999;
const MAX_PRICE = 100_000_000;
const OPEN_ORDER_STATUSES = ['pending', 'processed', 'shipped', 'disputed'];

export const PRODUCT_FIELDS = 'id, name, description, price, stock, category, size, condition, negotiable, images, seller_id, status, sold_count, created_at, seller:users!products_seller_id_fkey(id, name, avatar, faculty, self_delivery, delivery_fee)';

const SORTS = {
  newest: ['created_at', false],
  popular: ['sold_count', false],
  'price-low': ['price', true],
  'price-high': ['price', false],
};

// Status mengikuti stok & pilihan tampil/sembunyi penjual: stok 0 = 'sold' (habis)
const resolveStatus = (visibility, stock) => {
  if (visibility === 'inactive') return 'inactive';
  return stock > 0 ? 'active' : 'sold';
};

// Validasi & ambil field yang boleh diisi user
const pickProductFields = (body, { partial = false } = {}) => {
  const data = {};
  const has = (k) => body[k] !== undefined;
  const fail = (message) => { throw httpError(400, message); };

  if (!partial || has('name')) {
    data.name = text(body.name, 120);
    if (data.name.length < 3) fail('Nama barang minimal 3 karakter');
  }
  if (!partial || has('description')) {
    data.description = text(body.description, 3000);
    if (!data.description) fail('Deskripsi wajib diisi');
  }
  if (!partial || has('price')) {
    data.price = Number(body.price);
    if (!Number.isInteger(data.price) || data.price < 1 || data.price > MAX_PRICE) fail('Harga harus antara Rp1 dan Rp100.000.000');
  }
  if (!partial || has('category')) {
    if (!CATEGORIES.includes(body.category)) fail('Pilih kategori yang tersedia');
    data.category = body.category;
  }
  if (!partial || has('condition')) {
    if (!CONDITIONS.includes(body.condition)) fail('Pilih kondisi barang yang tersedia');
    data.condition = body.condition;
  }
  if (!partial || has('stock')) {
    const min = partial ? 0 : 1;
    data.stock = Number(body.stock ?? 1);
    if (!Number.isInteger(data.stock) || data.stock < min || data.stock > MAX_STOCK) fail(`Stok harus angka ${min}–${MAX_STOCK}`);
  }
  if (!partial || has('images')) {
    data.images = Array.isArray(body.images) ? [...new Set(body.images.filter(i => typeof i === 'string'))] : [];
    if (data.images.length === 0) fail('Minimal 1 foto barang');
    if (data.images.length > MAX_IMAGES) fail(`Maksimal ${MAX_IMAGES} foto`);
  }
  if (has('negotiable')) data.negotiable = body.negotiable === true;
  if (has('size')) data.size = text(body.size, 40) || null;
  return data;
};

const getManaged = async (req) => {
  const product = unwrap(await supabase.from('products')
    .select('id, seller_id, status, stock, images').eq('id', req.params.id).neq('status', 'deleted').maybeSingle());
  if (!product) throw httpError(404, 'Barang tidak ditemukan');
  if (req.user.role !== 'admin' && product.seller_id !== req.user.id) throw httpError(403, 'Ini bukan barangmu');
  return product;
};

// GET /products?q=&category=&condition=&min=&max=&sort=&seller=&page=&limit=
router.get('/', async (req, res) => {
  const { q, category, condition, min, max, sort, seller } = req.query;
  const limit = intInRange(req.query.limit, 24, 1, 48);
  const page = intInRange(req.query.page, 1, 1, 1000);

  let query = supabase.from('products').select(PRODUCT_FIELDS, { count: 'exact' }).eq('status', 'active');
  // Tiap kata harus ada di nama atau deskripsi, urutannya bebas
  for (const word of text(q, 80).toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6)) {
    query = query.like('search_text', `%${word.replace(/[\\%_*]/g, '\\$&')}%`);
  }
  if (CATEGORIES.includes(category)) query = query.eq('category', category);
  if (CONDITIONS.includes(condition)) query = query.eq('condition', condition);
  if (Number(min) > 0) query = query.gte('price', intInRange(Math.floor(Number(min)), 0, 0, MAX_PRICE));
  if (Number(max) > 0) query = query.lte('price', intInRange(Math.floor(Number(max)), MAX_PRICE, 0, MAX_PRICE));
  if (seller) {
    if (!/^[0-9a-f-]{36}$/i.test(seller)) throw httpError(404, 'Penjual tidak ditemukan');
    query = query.eq('seller_id', seller);
  }

  const [column, ascending] = SORTS[sort] || SORTS.newest;
  const from = (page - 1) * limit;
  const { data, count, error } = await query
    .order(column, { ascending }).order('id').range(from, from + limit - 1);

  if (error?.code === 'PGRST103') return res.json({ items: [], total: 0, page, limit }); // halaman di luar jangkauan
  if (error) throw error;
  res.json({ items: data, total: count, page, limit });
});

// GET /products/mine — semua barang milik user login (termasuk habis / disembunyikan)
router.get('/mine', requireAuth, async (req, res) => {
  res.json(unwrap(await supabase.from('products').select(PRODUCT_FIELDS)
    .eq('seller_id', req.user.id).neq('status', 'deleted').order('created_at', { ascending: false })));
});

// GET /products/:id — barang tersembunyi hanya terlihat oleh pemilik & admin
router.get('/:id', optionalAuth, async (req, res) => {
  const product = unwrap(await supabase.from('products').select(PRODUCT_FIELDS)
    .eq('id', req.params.id).neq('status', 'deleted').maybeSingle());
  const isManager = req.user && (req.user.role === 'admin' || req.user.id === product?.seller_id);
  if (!product || (product.status === 'inactive' && !isManager)) throw httpError(404, 'Barang tidak ditemukan');

  const stats = product.seller_id
    ? unwrap(await supabase.from('seller_stats').select('*').eq('seller_id', product.seller_id).maybeSingle())
    : null;
  const offer = req.user ? await findOffer(req.user.id, product.id) : null;
  res.json({ ...product, seller_stats: stats, my_offer: offer });
});

router.post('/', requireAuth, async (req, res) => {
  const fields = pickProductFields(req.body || {});
  const { images, uploaded } = await storeImages(fields.images, req.user.id);

  const { data, error } = await supabase.from('products')
    .insert({ ...fields, images, seller_id: req.user.id, seller_name: req.user.name, status: 'active' })
    .select(PRODUCT_FIELDS).single();
  if (error) {
    await removeImages(uploaded, req.user.id);
    throw error;
  }
  res.status(201).json(data);
});

// PUT /products/:id — ubah data, stok, atau tampil/sembunyikan
router.put('/:id', requireAuth, async (req, res) => {
  const product = await getManaged(req);
  const body = req.body || {};
  const fields = pickProductFields(body, { partial: true });

  if (body.status !== undefined && !['active', 'inactive'].includes(body.status)) {
    throw httpError(400, 'Status hanya boleh active atau inactive');
  }
  const touchesStock = body.status !== undefined || fields.stock !== undefined;
  if (touchesStock) {
    const visibility = body.status ?? (product.status === 'inactive' ? 'inactive' : 'active');
    fields.status = resolveStatus(visibility, fields.stock ?? product.stock);
  }
  if (Object.keys(fields).length === 0) throw httpError(400, 'Tidak ada perubahan');

  const ownerId = product.seller_id || req.user.id;
  let uploaded = [];
  if (fields.images) {
    ({ images: fields.images, uploaded } = await storeImages(fields.images, ownerId, product.images));
  }

  // Jika stok berubah karena ada pesanan masuk sejak dibaca, jangan ditimpa
  let update = supabase.from('products').update(fields).eq('id', product.id);
  if (touchesStock) update = update.eq('stock', product.stock);
  const { data, error } = await update.select(PRODUCT_FIELDS).maybeSingle();
  if (error || !data) {
    await removeImages(uploaded, ownerId);
    throw error || httpError(409, 'Stok baru saja berubah karena ada pesanan. Muat ulang lalu coba lagi.');
  }

  if (fields.images) await removeUnusedImages(product, product.images.filter(u => !fields.images.includes(u)), ownerId);
  res.json(data);
});

const ordersWith = (productId) => supabase.from('orders').select('id, status')
  .filter('items', 'cs', JSON.stringify([{ productId }]));

// Riwayat pesanan menampilkan foto barang, jadi foto barang yang pernah dipesan dipertahankan
const removeUnusedImages = async (product, urls, ownerId) => {
  if (urls.length === 0) return;
  const { data, error } = await ordersWith(product.id).limit(1);
  if (!error && data.length === 0) await removeImages(urls, ownerId);
};

router.delete('/:id', requireAuth, async (req, res) => {
  const product = await getManaged(req);
  const orders = unwrap(await ordersWith(product.id));
  if (orders.some(o => OPEN_ORDER_STATUSES.includes(o.status))) {
    throw httpError(409, 'Masih ada pesanan berjalan untuk barang ini. Selesaikan dulu, atau sembunyikan barangnya.');
  }

  if (orders.length > 0) {
    unwrap(await supabase.from('products').update({ status: 'deleted', stock: 0 }).eq('id', product.id));
    unwrap(await supabase.from('cart_items').delete().eq('product_id', product.id));
    unwrap(await supabase.from('favorites').delete().eq('product_id', product.id));
  } else {
    unwrap(await supabase.from('products').delete().eq('id', product.id));
    await removeImages(product.images, product.seller_id);
  }
  res.json({ message: 'Barang dihapus' });
});

// POST /products/:id/report — { reason }
router.post('/:id/report', requireAuth, async (req, res) => {
  const reason = text(req.body?.reason, 500);
  if (!reason) throw httpError(400, 'Tulis alasan laporan');
  const { error } = await supabase.from('reports')
    .insert({ reporter_id: req.user.id, product_id: req.params.id, reason });
  if (error?.code === '23505') throw httpError(409, 'Kamu sudah melaporkan barang ini');
  if (error?.code === '23503') throw httpError(404, 'Barang tidak ditemukan');
  if (error) throw error;
  res.status(201).json({ message: 'Laporan terkirim ke admin. Terima kasih.' });
});

export default router;
