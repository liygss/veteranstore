import express from 'express';
import supabase from '../db/connection.js';
import { deliverInBackground } from '../utils/deliver.js';
import { requireAuth } from '../middleware/auth.js';
import { httpError, isUuid, normalizePhone, requireUuid, text, unwrap } from '../utils/http.js';
import { proofUrl, removeProof, storeProof } from '../utils/images.js';

const router = express.Router();
router.use(requireAuth);
router.param('id', requireUuid);

// Aturan status, stok, dan notifikasi ada di fungsi database (db/006_nego_bayar_sengketa.sql & db/007_kurir.sql):
// place_order, order_action, courier_action, settle_stale_orders.
const ACTIONS = ['accept', 'reject', 'ship', 'cancel', 'complete', 'pay', 'confirm_payment', 'reject_payment',
  'dispute', 'resolve_cancel', 'resolve_complete'];
const COURIER_ACTIONS = ['pickup', 'drop', 'courier_fail'];
const NEEDS_REASON = ['reject', 'cancel', 'reject_payment', 'dispute', 'resolve_cancel', 'resolve_complete', 'courier_fail'];

export const ORDER_FIELDS = `*,
  buyer:users!orders_user_id_fkey(id, name, avatar, phone),
  seller:users!orders_seller_id_fkey(id, name, avatar, phone),
  courier:users!orders_courier_id_fkey(id, name, avatar, phone),
  review:reviews(rating, comment)`;

// Alamat jemput penjual (sering kali kosnya) hanya untuk kurir, bukan pembeli
const forBuyer = (order) => ({ ...order, pickup_address: null });

const settleStale = async () => {
  for (const job of ['settle_stale_orders', 'remind_orders']) {
    const { error } = await supabase.rpc(job);
    if (error) console.error(job, error.message);
  }
  deliverInBackground();
};

export const listOrders = async (column, userId) => {
  await settleStale();

  let query = supabase.from('orders').select(ORDER_FIELDS).order('created_at', { ascending: false }).limit(200);
  if (column) query = query.eq(column, userId);
  return unwrap(await query);
};

router.get('/my', async (req, res) => res.json((await listOrders('user_id', req.user.id)).map(forBuyer)));
router.get('/seller', async (req, res) => res.json(await listOrders('seller_id', req.user.id)));

// GET /orders/:id — detail untuk pembeli, penjual, dan admin
router.get('/:id', async (req, res) => {
  await settleStale();
  const order = unwrap(await supabase.from('orders').select(ORDER_FIELDS).eq('id', req.params.id).maybeSingle());
  const { id, role } = req.user;
  const view = order?.user_id === id ? 'buyer' : order?.seller_id === id ? 'seller' : role === 'admin' ? 'admin' : null;
  if (!order || !view) throw httpError(404, 'Pesanan tidak ditemukan');

  const showAccount = order.payment_method === 'transfer' && order.seller_id && ['processed', 'shipped', 'disputed'].includes(order.status);
  const [events, account, proof, courierPhoto] = await Promise.all([
    supabase.from('order_events').select('id, event, note, created_at, actor_id').eq('order_id', order.id).order('id').then(unwrap),
    showAccount ? supabase.from('users').select('payment_info').eq('id', order.seller_id).maybeSingle().then(unwrap) : null,
    order.payment_proof ? proofUrl(order.payment_proof) : null,
    order.courier_photo ? proofUrl(order.courier_photo) : null,
  ]);
  res.json({
    ...(view === 'buyer' ? forBuyer(order) : order), view, events, payment_info: account?.payment_info ?? null, payment_proof_url: proof, courier_photo_url: courierPhoto,
  });
});

// POST /orders — { productIds, expectedTotal (termasuk ongkir), address, phone, delivery, zone? (kurir), payment, note }
router.post('/', async (req, res) => {
  const body = req.body || {};
  const productIds = Array.isArray(body.productIds) ? [...new Set(body.productIds)] : [];
  if (productIds.length === 0 || productIds.length > 100 || !productIds.every(isUuid)) {
    throw httpError(400, 'Pilih barang yang mau dipesan');
  }
  if (!Number.isSafeInteger(body.expectedTotal)) throw httpError(400, 'Total pesanan tidak valid');
  const address = text(body.address, 500);
  if (address.length < 5) throw httpError(400, 'Isi titik COD atau alamat pengantaran');
  const phone = normalizePhone(body.phone);
  if (!phone) throw httpError(400, 'Nomor WhatsApp tidak valid. Contoh: 081234567890');
  if (!['meetup', 'delivery', 'courier'].includes(body.delivery)) throw httpError(400, 'Pilih cara serah terima');
  if (!['cash', 'transfer'].includes(body.payment)) throw httpError(400, 'Pilih cara pembayaran');

  const orderIds = unwrap(await supabase.rpc('place_order', {
    p_user_id: req.user.id,
    p_product_ids: productIds,
    p_expected_total: body.expectedTotal,
    p_address: address,
    p_phone: phone,
    p_delivery: body.delivery,
    p_payment: body.payment,
    p_note: text(body.note, 300) || null,
    p_zone: text(body.zone, 60) || null,
  }));
  res.status(201).json({ orderIds });
});

// PUT /orders/:id/action — { action, reason?, proof? (pay & drop, data URL) }
router.put('/:id/action', async (req, res) => {
  const { action, proof } = req.body || {};
  const byCourier = COURIER_ACTIONS.includes(action);
  if (!byCourier && !ACTIONS.includes(action)) throw httpError(400, 'Aksi tidak dikenal');
  const reason = text(req.body.reason, 300) || null;
  if (NEEDS_REASON.includes(action) && !reason) throw httpError(400, 'Tulis alasannya');
  if (byCourier && req.user.role !== 'admin') throw httpError(403, 'Khusus kurir');

  let proofPath = null;
  if (action === 'pay') {
    // Dicek sebelum upload supaya orang luar tidak bisa menaruh file di pesanan orang lain
    const mine = unwrap(await supabase.from('orders').select('id').eq('id', req.params.id).eq('user_id', req.user.id).maybeSingle());
    if (!mine) throw httpError(404, 'Pesanan tidak ditemukan');
    proofPath = await storeProof(proof, req.params.id);
  }

  if (action === 'drop') {
    const order = unwrap(await supabase.from('orders').select('id').eq('id', req.params.id).maybeSingle());
    if (!order) throw httpError(404, 'Pesanan tidak ditemukan');
    proofPath = await storeProof(proof, req.params.id);
  }

  const { data: status, error } = await (byCourier ? supabase.rpc('courier_action', {
    p_order_id: req.params.id, p_actor: req.user.id, p_action: action, p_reason: reason, p_photo: proofPath,
  }) : supabase.rpc('order_action', {
    p_order_id: req.params.id,
    p_actor: req.user.id,
    p_is_admin: req.user.role === 'admin',
    p_action: action,
    p_reason: reason,
    p_fee: 0, // ongkir sudah ditetapkan saat checkout
    p_proof: proofPath,
  }));
  if (error) {
    if (proofPath) await removeProof(proofPath);
    throw error;
  }
  res.json({ status });
});

// POST /orders/:id/review — { rating, comment } oleh pembeli setelah pesanan selesai
router.post('/:id/review', async (req, res) => {
  const rating = Number(req.body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw httpError(400, 'Pilih 1 sampai 5 bintang');

  const order = unwrap(await supabase.from('orders').select('id, seller_id, status')
    .eq('id', req.params.id).eq('user_id', req.user.id).maybeSingle());
  if (!order) throw httpError(404, 'Pesanan tidak ditemukan');
  if (order.status !== 'delivered' || !order.seller_id) throw httpError(409, 'Ulasan bisa ditulis setelah pesanan selesai');

  const { error } = await supabase.from('reviews').insert({
    order_id: order.id, buyer_id: req.user.id, seller_id: order.seller_id,
    rating, comment: text(req.body.comment, 1000) || null,
  });
  if (error?.code === '23505') throw httpError(409, 'Pesanan ini sudah kamu ulas');
  if (error) throw error;

  await supabase.from('notifications').insert({
    user_id: order.seller_id, title: 'Ulasan baru', body: `Kamu mendapat ${rating} bintang dari pembeli.`, link: `/toko/${order.seller_id}`,
  });
  res.status(201).json({ message: 'Ulasan terkirim' });
});

export default router;
