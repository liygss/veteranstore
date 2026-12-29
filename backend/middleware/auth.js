import supabase from '../db/connection.js';
import { httpError, unwrap } from '../utils/http.js';

const loadUser = async (req) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return null;

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;

  return unwrap(await supabase.from('users').select('*').eq('id', data.user.id).maybeSingle());
};

export const requireAuth = async (req, res, next) => {
  req.user = await loadUser(req);
  if (!req.user) throw httpError(401, 'Sesi berakhir. Silakan masuk lagi.');
  if (req.user.suspended_at) throw httpError(403, 'Akunmu sedang dinonaktifkan admin.');
  next();
};

// Tidak wajib login; req.user terisi jika tokennya valid
export const optionalAuth = async (req, res, next) => {
  req.user = await loadUser(req);
  next();
};

export const requireAdmin = (req, res, next) =>
  next(req.user?.role === 'admin' ? undefined : httpError(403, 'Akses ditolak'));
