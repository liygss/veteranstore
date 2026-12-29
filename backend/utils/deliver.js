import nodemailer from 'nodemailer';
import * as webpush from 'web-push';
import { waitUntil } from '@vercel/functions';
import supabase from '../db/connection.js';
import { unwrap } from './http.js';

// Pengiriman ke luar website: push (semua notifikasi) dan email (hanya soal pesanan).
// Keduanya opsional. Tanpa VAPID_* push mati, tanpa SMTP_* email mati, dan notifikasi di website tetap jalan.
const env = process.env;
const APP_URL = (env.APP_URL || 'http://localhost:5173').replace(/\/+$/, '');

export const pushKey = env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY ? env.VAPID_PUBLIC_KEY : null;
if (pushKey) {
  const subject = APP_URL.startsWith('https://') ? APP_URL : 'mailto:noreply@veteranstore.local';
  webpush.setVapidDetails(subject, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
}

const smtpPort = Number(env.SMTP_PORT) || 465;
const mailer = env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS ? nodemailer.createTransport({
  host: env.SMTP_HOST, port: smtpPort, secure: smtpPort === 465, requireTLS: smtpPort !== 465,
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
}) : null;

// Kerjakan setelah respons terkirim. Di Vercel waitUntil menjaga fungsi tetap hidup; di server biasa tidak berefek.
const inBackground = (promise) => waitUntil(promise.catch(err => console.error('pengiriman', err.message)));

/** message: { title, body, link, tag } */
const sendPush = async (userId, message) => {
  if (!pushKey) return;
  const subs = unwrap(await supabase.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', userId).limit(20));
  await Promise.all(subs.map(async ({ endpoint, p256dh, auth }) => {
    try {
      await webpush.sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(message), { TTL: 86_400, urgency: 'high', timeout: 10_000 });
    } catch (err) {
      // Izin dicabut atau browser dihapus
      if ([404, 410].includes(err.statusCode)) await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint);
      else console.error('push', err.statusCode || err.message);
    }
  }));
};
export const pushInBackground = (userId, message) => inBackground(sendPush(userId, message));

// ── Email ──
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rupiah = (n) => `Rp${n.toLocaleString('id-ID')}`;
const DELIVERY = { meetup: 'COD / ketemuan', courier: 'Kurir Veteran Store', delivery: 'Diantar penjual' };
const PAYMENT = { cash: 'Tunai saat barang diterima', transfer: 'Transfer ke penjual' };
const ORDER_LINK = /^\/orders\/([0-9a-f-]{36})$/;

const orderRows = (order, userId) => [
  ...order.items.map(i => [`${i.name} (${i.qty}x)`, rupiah(i.price * i.qty)]),
  ...(order.shipping_fee > 0 ? [['Ongkir penjual', rupiah(order.shipping_fee)]] : []),
  ['Total', rupiah(order.total)],
  ...(order.courier_fee > 0 ? [['Ongkir, dibayar pembeli ke kurir', rupiah(order.courier_fee)]] : []),
  order.user_id === userId ? ['Penjual', order.seller?.name || '-'] : ['Pembeli', order.buyer?.name || '-'],
  ['Serah terima', DELIVERY[order.delivery_method]],
  ['Pembayaran', PAYMENT[order.payment_method]],
];

const composeEmail = (note, order) => {
  const url = APP_URL + note.link;
  const rows = orderRows(order, note.user_id);
  const code = `#${order.id.slice(0, 8)}`;
  return {
    subject: `${note.title} (${code})`,
    text: [`Halo ${note.name},`, '', `${note.title}.`, note.body, '', ...rows.map(([k, v]) => `${k}: ${v}`), '', `Lihat pesanan: ${url}`, '',
      'Veteran Store tidak pernah meminta password atau kode OTP.'].join('\n'),
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#101A0C;font-size:15px;line-height:1.5">
<p style="font-weight:bold;color:#2A4A18">Veteran Store</p>
<h1 style="font-size:20px;margin:0 0 8px">${escapeHtml(note.title)}</h1>
<p style="margin:0 0 16px">Halo ${escapeHtml(note.name)}. ${escapeHtml(note.body)}</p>
<table style="width:100%;border-collapse:collapse;margin-bottom:20px">${rows.map(([k, v]) =>
    `<tr><td style="padding:8px 0;border-bottom:1px solid #E3E4DC;color:#5B6456">${escapeHtml(k)}</td><td style="padding:8px 0;border-bottom:1px solid #E3E4DC;text-align:right">${escapeHtml(v)}</td></tr>`).join('')}</table>
<p><a href="${escapeHtml(url)}" style="background:#2A4A18;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Lihat pesanan ${code}</a></p>
<p style="color:#5B6456;font-size:13px;margin-top:24px">Veteran Store tidak pernah meminta password atau kode OTP.</p>
</div>`,
  };
};

const sendEmail = async (note) => {
  const orderId = ORDER_LINK.exec(note.link || '')?.[1];
  if (!mailer || !orderId || note.email.endsWith('.local')) return; // .local = akun admin tanpa kotak surat
  const order = unwrap(await supabase.from('orders')
    .select('id, user_id, items, total, shipping_fee, courier_fee, delivery_method, payment_method, buyer:users!orders_user_id_fkey(name), seller:users!orders_seller_id_fkey(name)')
    .eq('id', orderId).maybeSingle());
  if (!order) return;
  await mailer.sendMail({
    from: { name: 'Veteran Store', address: env.MAIL_FROM || env.SMTP_USER },
    to: { name: note.name, address: note.email },
    ...composeEmail(note, order),
  });
};

const deliverOne = async (note) => {
  if (note.attempts === 1) await sendPush(note.user_id, { title: note.title, body: note.body, link: note.link, tag: note.link });
  await sendEmail(note);
  unwrap(await supabase.from('notifications').update({ delivered_at: new Date().toISOString() }).eq('id', note.id));
};

// Kosongkan antrean notifikasi. Baris yang gagal dicoba lagi oleh claim_deliveries().
let running = null;
let again = false;
const drain = async () => {
  do {
    again = false;
    const notes = unwrap(await supabase.rpc('claim_deliveries'));
    for (let i = 0; i < notes.length; i += 5) {
      const results = await Promise.allSettled(notes.slice(i, i + 5).map(deliverOne));
      results.filter(r => r.status === 'rejected').forEach(r => console.error('kirim notifikasi', r.reason.message));
    }
    if (notes.length === 50) again = true;
  } while (again);
};
export const deliver = () => {
  if (running) {
    again = true;
    return running;
  }
  running = drain().finally(() => { running = null; });
  return running;
};

// Setiap permintaan yang mengubah data bisa menghasilkan notifikasi: kirim setelah responsnya selesai
export const deliverAfterWrites = (req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    inBackground(new Promise(resolve => { res.once('close', resolve); }).then(deliver));
  }
  next();
};

export const deliverInBackground = () => inBackground(deliver());

/** Pekerjaan berkala: tutup pesanan yang lewat batas, ingatkan yang hampir, lalu kirim antreannya */
export const runScheduled = async () => {
  unwrap(await supabase.rpc('settle_stale_orders'));
  unwrap(await supabase.rpc('remind_orders')); // setelah settle, supaya yang sudah lewat batas tidak ikut diingatkan
  await deliver();
};
