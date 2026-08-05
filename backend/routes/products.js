import express from 'express';
import supabase from '../db/connection.js';

const router = express.Router();

// 1. GET SEMUA PRODUK (aktif)
router.get('/', async (req, res) => {
  try {
    const { data: rows, error } = await supabase
      .from('products')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Pastikan images berupa array
    const formattedProducts = rows.map(row => {
      let parsedImages = [];
      try {
        parsedImages = typeof row.images === 'string' ? JSON.parse(row.images) : (row.images || []);
      } catch (e) {
        parsedImages = [];
      }
      return { ...row, images: parsedImages };
    });

    res.json(formattedProducts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. GET PRODUK BY ID
router.get('/:id', async (req, res) => {
  try {
    const { data: row, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error || !row) {
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }

    let parsedImages = [];
    try {
      parsedImages = typeof row.images === 'string' ? JSON.parse(row.images) : (row.images || []);
    } catch (e) {
      parsedImages = [];
    }

    res.json({ ...row, images: parsedImages });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. POST PRODUK BARU
router.post('/', async (req, res) => {
  const { name, description, price, category, size, condition, images, sellerId, sellerName } = req.body;
  try {
    const { data, error } = await supabase
      .from('products')
      .insert({
        name,
        description,
        price,
        category,
        size,
        "condition": condition,
        images: JSON.stringify(images || []),
        seller_id: sellerId,
        seller_name: sellerName || null,
        status: 'active'
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      id: data.id,
      ...data,
      images: typeof data.images === 'string' ? JSON.parse(data.images) : data.images
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 4. UPDATE PRODUK
router.put('/:id', async (req, res) => {
  const { name, description, price, category, size, condition, images } = req.body;
  try {
    const { error } = await supabase
      .from('products')
      .update({
        name,
        description,
        price,
        category,
        size,
        "condition": condition,
        images: JSON.stringify(images || [])
      })
      .eq('id', req.params.id);

    if (error) throw error;
    res.json({ message: 'Produk diperbarui' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 5. DELETE PRODUK
router.delete('/:id', async (req, res) => {
  try {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    res.json({ message: 'Produk dihapus' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
