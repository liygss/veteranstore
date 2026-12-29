import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { pushInBackground } from '../utils/deliver.js';
import { httpError, intInRange, isUuid, requireUuid, text, unwrap } from '../utils/http.js';

const router = express.Router();
router.use(requireAuth);
router.param('partnerId', requireUuid);

// Percakapan dikenali dari lawan bicaranya; urutan user_a < user_b menjaga satu baris per pasangan
const pair = (a, b) => (a < b ? { user_a: a, user_b: b } : { user_a: b, user_b: a });

const findConversation = async (me, partner) =>
  unwrap(await supabase.from('conversations').select('id').match(pair(me, partner)).maybeSingle());

router.get('/', async (req, res) => {
  res.json(unwrap(await supabase.rpc('list_conversations', { p_user_id: req.user.id })));
});

// GET /chat/:partnerId?after=<id pesan terakhir> — sekaligus menandai pesan masuk sudah dibaca
router.get('/:partnerId', async (req, res) => {
  const { partnerId } = req.params;
  const after = intInRange(req.query.after, 0, 0, Number.MAX_SAFE_INTEGER);

  const partner = unwrap(await supabase.from('users').select('id, name, avatar, faculty').eq('id', partnerId).maybeSingle());
  if (!partner || partnerId === req.user.id) throw httpError(404, 'Pengguna tidak ditemukan');

  const conversation = await findConversation(req.user.id, partnerId);
  if (!conversation) return res.json({ partner, messages: [] });

  const messages = unwrap(await supabase.from('messages')
    .select('id, sender_id, body, created_at, read_at, product:products(id, name, price, images)')
    .eq('conversation_id', conversation.id).gt('id', after)
    .order('id', { ascending: false }).limit(100)).reverse();

  if (messages.some(m => m.sender_id === partnerId && !m.read_at)) {
    unwrap(await supabase.from('messages').update({ read_at: new Date().toISOString() })
      .eq('conversation_id', conversation.id).eq('sender_id', partnerId).is('read_at', null));
  }
  res.json({ partner, messages });
});

// POST /chat/:partnerId — { body, productId? }
router.post('/:partnerId', async (req, res) => {
  const { partnerId } = req.params;
  const body = text(req.body?.body, 2000);
  if (!body) throw httpError(400, 'Pesan kosong');
  if (partnerId === req.user.id) throw httpError(400, 'Tidak bisa mengirim pesan ke diri sendiri');

  const { data: conversation, error } = await supabase.from('conversations')
    .upsert({ ...pair(req.user.id, partnerId), last_message_at: new Date().toISOString() }, { onConflict: 'user_a,user_b' })
    .select('id').single();
  if (error?.code === '23503') throw httpError(404, 'Pengguna tidak ditemukan');
  if (error) throw error;

  const message = await supabase.from('messages').insert({
    conversation_id: conversation.id, sender_id: req.user.id, body,
    product_id: isUuid(req.body.productId) ? req.body.productId : null,
  }).select('id, sender_id, body, created_at, read_at, product:products(id, name, price, images)').single();
  if (message.error?.code === '23503') throw httpError(404, 'Barang tidak ditemukan');
  const sent = unwrap(message);
  pushInBackground(partnerId, { title: `Chat dari ${req.user.name}`, body: body.slice(0, 120), link: `/chat/${req.user.id}`, tag: `chat-${req.user.id}` });
  res.status(201).json(sent);
});

export default router;
