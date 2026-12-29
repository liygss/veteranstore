import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { httpError, isUuid, requireUuid, unwrap } from '../utils/http.js';

const router = express.Router();
router.use(requireAuth);
router.param('id', requireUuid);

const DEAL_HOURS = 48; // lama harga yang disetujui berlaku
const OFFER_FIELDS = 'id, price, status, expires_at, updated_at';
const PRODUCT = 'product:products!inner(id, name, price, images, seller_id, status)';

const rupiah = (n) => `Rp${n.toLocaleString('id-ID')}`;
const notify = async (userId, title, body, link) => {
  const { error } = await supabase.from('notifications').insert({ user_id: userId, title, body, link });
  if (error) console.error('notifikasi tawaran', error.message);
};

// Tawaran pembeli untuk satu barang; yang sudah lewat masa berlaku atau terpakai dianggap tidak ada
export const findOffer = async (buyerId, productId) => {
  const offer = unwrap(await supabase.from('offers').select(OFFER_FIELDS)
    .eq('buyer_id', buyerId).eq('product_id', productId).neq('status', 'used').maybeSingle());
  return offer?.status === 'accepted' && new Date(offer.expires_at) <= new Date() ? null : offer;
};

// Map productId → harga yang sudah disetujui penjual. Aturannya sama dengan checkout_cart di database.
export const dealPrices = async (buyerId) => {
  const rows = unwrap(await supabase.from('offers').select('product_id, price')
    .eq('buyer_id', buyerId).eq('status', 'accepted').gt('expires_at', new Date().toISOString()));
  return new Map(rows.map(o => [o.product_id, o.price]));
};

router.get('/mine', async (req, res) => {
  res.json(unwrap(await supabase.from('offers').select(`${OFFER_FIELDS}, ${PRODUCT}`)
    .eq('buyer_id', req.user.id).eq('product.status', 'active')
    .or(`status.in.(pending,countered),and(status.eq.accepted,expires_at.gt.${new Date().toISOString()})`)
    .order('updated_at', { ascending: false }).limit(100)));
});

router.get('/seller', async (req, res) => {
  res.json(unwrap(await supabase.from('offers')
    .select(`${OFFER_FIELDS}, ${PRODUCT}, buyer:users!offers_buyer_id_fkey(id, name, avatar)`)
    .eq('product.seller_id', req.user.id).eq('product.status', 'active').in('status', ['pending', 'countered'])
    .order('updated_at', { ascending: false }).limit(100)));
});

const parsePrice = (value, below) => {
  const price = Number(value);
  if (!Number.isInteger(price) || price < 1) throw httpError(400, 'Harga tawaran tidak valid');
  if (price >= below) throw httpError(400, `Tawaran harus di bawah harga barang (${rupiah(below)})`);
  return price;
};

// POST /offers — { productId, price } harga per barang, oleh pembeli
router.post('/', async (req, res) => {
  const { productId } = req.body || {};
  if (!isUuid(productId)) throw httpError(404, 'Barang tidak ditemukan');
  const product = unwrap(await supabase.from('products')
    .select('id, name, price, seller_id, status, negotiable').eq('id', productId).maybeSingle());
  if (!product || product.status !== 'active' || !product.seller_id) throw httpError(409, 'Barang ini sedang tidak tersedia');
  if (product.seller_id === req.user.id) throw httpError(400, 'Ini barang jualanmu sendiri');
  if (!product.negotiable) throw httpError(409, 'Harga barang ini tidak bisa ditawar');
  const price = parsePrice(req.body.price, product.price);

  const current = await findOffer(req.user.id, productId);
  if (current?.status === 'pending') throw httpError(409, 'Tawaranmu belum dijawab penjual');
  if (current?.status === 'accepted') throw httpError(409, 'Tawaranmu sudah disetujui. Langsung pesan saja.');

  const offer = unwrap(await supabase.from('offers').upsert({
    buyer_id: req.user.id, product_id: productId, price, status: 'pending', expires_at: null, updated_at: new Date().toISOString(),
  }, { onConflict: 'buyer_id,product_id' }).select(OFFER_FIELDS).single());
  await notify(product.seller_id, 'Tawaran baru', `${req.user.name} menawar "${product.name}" ${rupiah(price)}.`, '/seller');
  res.status(201).json(offer);
});

// PUT /offers/:id — { action: accept | reject | counter, price? }
// Penjual menjawab tawaran 'pending'; pembeli menjawab harga balasan ('countered').
router.put('/:id', async (req, res) => {
  const { action } = req.body || {};
  if (!['accept', 'reject', 'counter'].includes(action)) throw httpError(400, 'Aksi tidak dikenal');
  const offer = unwrap(await supabase.from('offers').select(`${OFFER_FIELDS}, buyer_id, ${PRODUCT}`)
    .eq('id', req.params.id).maybeSingle());
  const isSeller = offer?.product.seller_id === req.user.id;
  if (!offer || !(isSeller || offer.buyer_id === req.user.id)) throw httpError(404, 'Tawaran tidak ditemukan');

  const turn = isSeller ? 'pending' : 'countered';
  if (offer.status !== turn) throw httpError(409, 'Tawaran ini sudah dijawab. Muat ulang halaman.');
  if (action === 'counter' && !isSeller) throw httpError(400, 'Kirim tawaran baru dari halaman barang');
  if (action !== 'reject' && offer.product.status !== 'active') throw httpError(409, 'Barang ini sedang tidak tersedia');

  const now = new Date();
  const changes = { updated_at: now.toISOString() };
  if (action === 'accept') {
    changes.status = 'accepted';
    changes.expires_at = new Date(now.getTime() + DEAL_HOURS * 3600_000).toISOString();
  } else if (action === 'reject') {
    changes.status = 'rejected';
  } else {
    changes.status = 'countered';
    changes.price = parsePrice(req.body.price, offer.product.price);
    if (changes.price <= offer.price) throw httpError(400, `Harga balasan harus di atas tawaran pembeli (${rupiah(offer.price)})`);
  }

  // Syarat status & harga mencegah jawaban ganda, atau menyetujui harga yang baru saja diganti
  const updated = unwrap(await supabase.from('offers').update(changes)
    .eq('id', offer.id).eq('status', turn).eq('price', offer.price).select(OFFER_FIELDS).maybeSingle());
  if (!updated) throw httpError(409, 'Tawaran ini baru saja berubah. Muat ulang halaman.');

  const { name, id, seller_id: sellerId } = offer.product;
  if (isSeller) {
    const [title, body] = {
      accept: ['Tawaranmu disetujui', `"${name}" bisa kamu beli ${rupiah(updated.price)} dalam ${DEAL_HOURS} jam.`],
      reject: ['Tawaranmu ditolak', `Penjual belum bisa melepas "${name}" di harga itu.`],
      counter: ['Penjual membalas tawaranmu', `"${name}" ditawarkan ${rupiah(updated.price)}.`],
    }[action];
    await notify(offer.buyer_id, title, body, `/product/${id}`);
  } else {
    await notify(sellerId, action === 'accept' ? 'Harga balasan disetujui' : 'Harga balasan ditolak',
      `${req.user.name}: "${name}" ${rupiah(updated.price)}.`, '/seller');
  }
  res.json(updated);
});

export default router;
