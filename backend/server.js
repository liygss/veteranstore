import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { perIp, writes } from './middleware/limits.js';
import { timingSafeEqual } from 'node:crypto';
import { deliver, deliverAfterWrites, runScheduled } from './utils/deliver.js';
import { errorHandler, httpError, notFound } from './utils/http.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import cartRoutes from './routes/cart.js';
import orderRoutes from './routes/orders.js';
import favoriteRoutes from './routes/favorites.js';
import courierRoutes from './routes/courier.js';
import offerRoutes from './routes/offers.js';
import sellerRoutes from './routes/sellers.js';
import chatRoutes from './routes/chat.js';
import pushRoutes from './routes/push.js';
import notificationRoutes from './routes/notifications.js';
import adminRoutes from './routes/admin.js';

dotenv.config({ quiet: true });
const app = express();

app.set('trust proxy', 1); // di belakang proxy Vercel / Render
app.use(helmet());

// CORS_ORIGINS="https://a.com,https://b.com". Kosong = semua origin; ini tetap aman dari
// CSRF karena login memakai header Authorization, bukan cookie.
const origins = (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : undefined));

app.get('/api/health', (req, res) => res.json({ status: 'OK' }));
app.use(perIp, writes);

// Dipanggil Vercel Cron (vercel.json) atau layanan cron lain dengan header "Authorization: Bearer <CRON_SECRET>"
app.get('/api/cron', async (req, res) => {
  const given = Buffer.from(req.headers.authorization || '');
  const expected = Buffer.from(`Bearer ${process.env.CRON_SECRET}`);
  if (!process.env.CRON_SECRET || given.length !== expected.length || !timingSafeEqual(given, expected)) throw httpError(404, 'Endpoint tidak ditemukan');
  await runScheduled();
  res.json({ status: 'OK' });
});
app.use(deliverAfterWrites);

// Hanya produk, profil, dan pesanan (bukti transfer & serah terima) yang mengirim foto (base64)
const withPhotos = express.json({ limit: '10mb' });
app.use('/api/products', withPhotos);
app.use('/api/auth', withPhotos);
app.use('/api/orders', withPhotos);
app.use(express.json({ limit: '50kb' }));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/courier', courierRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/sellers', sellerRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Backend berjalan di port ${PORT}`));
  const log = (err) => console.error('jadwal', err.message);
  setInterval(() => deliver().catch(log), 30_000);
  setInterval(() => runScheduled().catch(log), 15 * 60_000);
  runScheduled().catch(log);
}
