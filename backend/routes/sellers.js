import express from 'express';
import supabase from '../db/connection.js';
import { httpError, requireUuid, unwrap } from '../utils/http.js';

const router = express.Router();
router.param('id', requireUuid);

// GET /sellers/:id — profil toko publik. Email & nomor HP sengaja tidak ikut.
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const [seller, stats, reviews] = await Promise.all([
    supabase.from('users').select('id, name, avatar, faculty, bio, created_at')
      .eq('id', id).is('suspended_at', null).maybeSingle(),
    supabase.from('seller_stats').select('*').eq('seller_id', id).maybeSingle(),
    supabase.from('reviews').select('id, rating, comment, created_at, buyer:users!reviews_buyer_id_fkey(name, avatar)')
      .eq('seller_id', id).order('created_at', { ascending: false }).limit(50),
  ]).then(results => results.map(unwrap));

  if (!seller) throw httpError(404, 'Toko tidak ditemukan');
  res.json({ ...seller, stats, reviews });
});

export default router;
