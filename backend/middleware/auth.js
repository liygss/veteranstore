import supabase from '../db/connection.js';

// Middleware: verify Supabase JWT token dari Authorization header
export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token tidak ditemukan' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      return res.status(401).json({ message: 'Token tidak valid' });
    }

    // Ambil profile dari tabel users
    const { data: profile } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    req.user = profile || { id: user.id, email: user.email, role: 'customer' };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Autentikasi gagal' });
  }
};

// Middleware: optional auth (tidak wajib login tapi jika login, attach user)
export const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];

  try {
    const { data: { user } } = await supabase.auth.getUser(token);
    if (user) {
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();
      req.user = profile;
    }
  } catch (err) {
    // Silent fail — user tetap null
  }

  next();
};
