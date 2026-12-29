import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const base = {
  windowMs: 60_000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' },
};

// Longgar per IP karena mahasiswa di Wi-Fi kampus berbagi IP yang sama
export const perIp = rateLimit({ ...base, limit: 1500 });

// Ketat per akun untuk operasi tulis
export const writes = rateLimit({
  ...base,
  limit: 60,
  skip: (req) => ['GET', 'HEAD', 'OPTIONS'].includes(req.method),
  keyGenerator: (req) => req.headers.authorization || ipKeyGenerator(req.ip),
});
