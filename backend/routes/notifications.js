import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { unwrap } from '../utils/http.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  res.json(unwrap(await supabase.from('notifications').select('id, title, body, link, read_at, created_at')
    .eq('user_id', req.user.id).order('id', { ascending: false }).limit(50)));
});

// GET /notifications/counts — angka untuk badge navbar: { messages, notifications }
router.get('/counts', async (req, res) => {
  res.json(unwrap(await supabase.rpc('unread_counts', { p_user_id: req.user.id })));
});

router.post('/read', async (req, res) => {
  unwrap(await supabase.from('notifications').update({ read_at: new Date().toISOString() })
    .eq('user_id', req.user.id).is('read_at', null));
  res.json({ message: 'ok' });
});

export default router;
