import { randomUUID } from 'node:crypto';
import supabase from '../db/connection.js';
import { httpError } from './http.js';

const BUCKET = 'product-images'; // dibuat di db/004_storage_foto_produk.sql
const MAX_BYTES = 5 * 1024 * 1024;

// Jenis file dicek dari isi filenya, bukan dari label yang dikirim browser
const detectType = (buf) => {
  if (buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { ext: 'jpg', mime: 'image/jpeg' };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  return null;
};

const badRequest = (message) => httpError(400, message);

const PROOF_BUCKET = 'payment-proofs'; // privat, dibuat di db/006_nego_bayar_sengketa.sql
const PROOF_LINK_SECONDS = 600;

const decodeImage = (value) => {
  const match = /^data:image\/[a-z+.-]+;base64,/i.exec(value);
  if (!match) throw badRequest('Foto tidak valid');
  const buffer = Buffer.from(value.slice(match[0].length), 'base64');
  if (buffer.length > MAX_BYTES) throw badRequest('Ukuran foto maksimal 5 MB');
  const type = detectType(buffer);
  if (!type) throw badRequest('Foto harus berformat JPG, PNG, atau WebP');
  return { buffer, ...type };
};

// Hapus foto milik ownerId dari Storage. Foto di folder pengguna lain diabaikan.
// Kegagalan hanya dicatat: data produk sudah terlanjur berubah.
export const removeImages = async (urls, ownerId) => {
  const base = supabase.storage.from(BUCKET).getPublicUrl('').data.publicUrl.replace(/\/*$/, '/');
  const paths = urls
    .filter(u => u?.startsWith(`${base}${ownerId}/`) && !u.includes('..'))
    .map(u => u.slice(base.length));
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) console.error('Gagal menghapus foto', paths, error.message);
};

// Upload foto baru (data URL) dan kembalikan { images, uploaded }, urutan foto tetap.
// `existing` = foto yang sudah dimiliki produk; URL lain ditolak supaya
// pengguna tidak bisa memakai (lalu menghapus) foto barang orang lain.
export const storeImages = async (images, userId, existing = []) => {
  const items = images.map(i => (existing.includes(i) ? i : decodeImage(i)));

  const results = await Promise.allSettled(items.map(async (item) => {
    if (typeof item === 'string') return { url: item };
    const path = `${userId}/${randomUUID()}.${item.ext}`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, item.buffer, { contentType: item.mime, cacheControl: '31536000' });
    if (error) throw error;
    return { url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl, isNew: true };
  }));

  const done = results.filter(r => r.status === 'fulfilled').map(r => r.value);
  const uploaded = done.filter(r => r.isNew).map(r => r.url);
  const failed = results.find(r => r.status === 'rejected');
  if (failed) {
    await removeImages(uploaded, userId);
    throw failed.reason;
  }
  return { images: done.map(r => r.url), uploaded };
};

// Bukti transfer & foto serah terima kurir: simpan path-nya saja, lalu buat tautan sementara saat dibuka
export const storeProof = async (image, orderId) => {
  const { buffer, ext, mime } = decodeImage(typeof image === 'string' ? image : '');
  const path = `${orderId}/${randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(PROOF_BUCKET).upload(path, buffer, { contentType: mime });
  if (error) throw error;
  return path;
};

export const removeProof = async (path) => {
  const { error } = await supabase.storage.from(PROOF_BUCKET).remove([path]);
  if (error) console.error('Gagal menghapus bukti transfer', path, error.message);
};

export const proofUrl = async (path) => {
  const { data, error } = await supabase.storage.from(PROOF_BUCKET).createSignedUrl(path, PROOF_LINK_SECONDS);
  if (error) console.error('Gagal membuka bukti transfer', path, error.message);
  return data?.signedUrl ?? null;
};
