import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// GET /orders/my — user lihat pesanan sendiri (buyer)
router.get('/my', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /orders/seller — seller lihat pesanan yang berisi produk mereka
router.get('/seller', requireAuth, async (req, res) => {
  try {
    // Ambil semua produk milik seller ini
    const { data: sellerProducts } = await supabase
      .from('products')
      .select('id')
      .eq('seller_id', req.user.id);

    const sellerProductIds = (sellerProducts || []).map(p => p.id);
    if (sellerProductIds.length === 0) {
      return res.json([]);
    }

    // Ambil semua orders, filter client-side karena items adalah JSONB
    const { data: allOrders, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Filter orders yang berisi produk seller
    const sellerOrders = (allOrders || []).filter(order => {
      const items = typeof order.items === 'string' ? JSON.parse(order.items) : (order.items || []);
      return items.some(item => sellerProductIds.includes(item.productId));
    });

    res.json(sellerOrders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /orders/all — admin only
router.get('/all', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Akses ditolak' });
  }
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /orders — buat pesanan baru
router.post('/', requireAuth, async (req, res) => {
  const { userId, items, total, shippingAddress } = req.body;
  try {
    const { data, error } = await supabase
      .from('orders')
      .insert({
        user_id: userId,
        items: JSON.stringify(items),
        total,
        shipping_address: shippingAddress,
        status: 'pending'
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ id: data.id, message: 'Order created' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /orders/:id/status — admin only
router.put('/:id/status', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Akses ditolak' });
  }
  const { status } = req.body;
  try {
    const { error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', req.params.id);

    if (error) throw error;
    res.json({ message: 'Status updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /orders/:id/cancel — user batalkan pesanan sendiri
router.put('/:id/cancel', requireAuth, async (req, res) => {
  try {
    const { data: order, error: fetchError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (fetchError || !order) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    }

    if (order.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Hanya pesanan pending yang bisa dibatalkan' });
    }

    const { error } = await supabase
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('id', req.params.id);

    if (error) throw error;
    res.json({ message: 'Pesanan dibatalkan' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
