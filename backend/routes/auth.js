import express from 'express';
import supabase from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, password, role = 'customer' } = req.body;
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name, role }
      }
    });

    if (error) {
      return res.status(400).json({ message: error.message });
    }

    const user = data.user;
    res.status(201).json({
      user: {
        id: user.id,
        name: user.user_metadata?.name || name,
        email: user.email,
        role: user.user_metadata?.role || 'customer'
      },
      token: data.session?.access_token || null,
      message: data.session ? null : 'Cek email untuk verifikasi'
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      return res.status(401).json({ message: error.message });
    }

    const { data: profile } = await supabase
      .from('users')
      .select('*')
      .eq('id', data.user.id)
      .single();

    const userProfile = profile || {
      id: data.user.id,
      name: data.user.user_metadata?.name || email.split('@')[0],
      email: data.user.email,
      role: data.user.user_metadata?.role || 'customer'
    };

    res.json({
      user: {
        id: userProfile.id,
        name: userProfile.name,
        email: userProfile.email,
        role: userProfile.role,
        avatar: userProfile.avatar
      },
      token: data.session.access_token
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/google — ensure profile exists after Supabase OAuth redirect
router.post('/google', requireAuth, async (req, res) => {
  try {
    const { name, email, avatar } = req.body;

    const { data: existing } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (!existing) {
      const { error } = await supabase
        .from('users')
        .insert({
          id: req.user.id,
          name: name || email.split('@')[0],
          email,
          role: 'customer',
          avatar
        });

      if (error) throw error;
    }

    const { data: profile } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.user.id)
      .single();

    res.json({
      user: {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role,
        avatar: profile.avatar
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/logout
router.post('/logout', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const token = authHeader.split(' ')[1];
      await supabase.auth.admin.signOut(token);
    }
    res.json({ message: 'Logged out' });
  } catch (err) {
    res.json({ message: 'Logged out' });
  }
});

// GET /api/auth/users — admin only
router.get('/users', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Akses ditolak' });
  }
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me — get current user profile
router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

export default router;
