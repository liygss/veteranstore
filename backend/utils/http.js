// Error dengan pesan yang aman ditampilkan ke pengguna
export const httpError = (status, message) => Object.assign(new Error(message), { status, expose: true });

// Ambil data dari hasil Supabase atau lempar error-nya
export const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value) => typeof value === 'string' && UUID.test(value);

// Untuk router.param(): id yang bukan UUID pasti tidak ada di database
export const requireUuid = (req, res, next, value) =>
  next(isUuid(value) ? undefined : httpError(404, 'Data tidak ditemukan'));

export const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export const intInRange = (value, fallback, min, max) => {
  const n = Number(value);
  return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

// Nomor HP Indonesia → format internasional tanpa '+', siap dipakai di wa.me
export const normalizePhone = (value) => {
  const digits = String(value ?? '').replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628');
  return /^628\d{7,12}$/.test(digits) ? digits : null;
};

export const notFound = (req, res, next) => next(httpError(404, 'Endpoint tidak ditemukan'));

// Express mengenali error handler dari 4 parameternya
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err.expose && err.status) return res.status(err.status).json({ message: err.message });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Ukuran foto terlalu besar' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Format data tidak valid' });
  // RAISE EXCEPTION dari fungsi database kita sendiri (checkout_cart, order_action)
  if (err.code === 'P0001') return res.status(409).json({ message: err.message });
  console.error(req.method, req.path, err);
  res.status(500).json({ message: 'Terjadi gangguan di server. Coba lagi sebentar lagi.' });
};
