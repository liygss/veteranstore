import express from 'express';
import supabase from '../db/connection.js';

const router = express.Router();

// GET cart items untuk user
router.get('/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('cart_items')
      .select('*')
      .eq('user_id', req.params.userId);

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST tambah item ke cart (upsert)
router.post('/', async (req, res) => {
  const { userId, productId, qty = 1 } = req.body;
  try {
    // Cek apakah item sudah ada
    const { data: existing } = await supabase
      .from('cart_items')
      .select('*')
      .eq('user_id', userId)
      .eq('product_id', productId)
      .single();

    if (existing) {
      // Update qty
      const { error } = await supabase
        .from('cart_items')
        .update({ qty: existing.qty + qty })
        .eq('user_id', userId)
        .eq('product_id', productId);
      if (error) throw error;
    } else {
      // Insert baru
      const { error } = await supabase
        .from('cart_items')
        .insert({ user_id: userId, product_id: productId, qty });
      if (error) throw error;
    }

    res.json({ message: 'Cart updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE hapus item dari cart
router.delete('/', async (req, res) => {
  const { userId, productId } = req.query;
  try {
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', userId)
      .eq('product_id', productId);

    if (error) throw error;
    res.json({ message: 'Item removed from cart' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE clear semua cart
router.delete('/clear/:userId', async (req, res) => {
  try {
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', req.params.userId);

    if (error) throw error;
    res.json({ message: 'Cart cleared' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
