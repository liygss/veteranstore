// CATEGORIES & CONDITIONS harus sama dengan backend/utils/constants.js
export const CATEGORIES = [
  { name: 'Aksesori & Gadget', icon: 'fa-mobile-screen' },
  { name: 'Buku & Alat Tulis', icon: 'fa-book' },
  { name: 'Elektronik', icon: 'fa-laptop' },
  { name: 'Fashion', icon: 'fa-shirt' },
  { name: 'Alat Kuliah', icon: 'fa-calculator' },
  { name: 'Perabot Kos', icon: 'fa-couch' },
  { name: 'Lainnya', icon: 'fa-box' },
];
export const CONDITIONS = ['Baru', 'Seperti Baru', 'Baik', 'Ada Minus'];

export const ORDER_STATUS = {
  pending: { badge: 'badge-gold', icon: 'fa-clock', label: 'Menunggu penjual' },
  processed: { badge: 'badge-blue', icon: 'fa-handshake', label: 'Diterima penjual' },
  shipped: { badge: 'badge-purple', icon: 'fa-truck', label: 'Dikirim / siap COD' },
  disputed: { badge: 'badge-red', icon: 'fa-triangle-exclamation', label: 'Diperiksa admin' },
  delivered: { badge: 'badge-green', icon: 'fa-circle-check', label: 'Selesai' },
  cancelled: { badge: 'badge-red', icon: 'fa-circle-xmark', label: 'Dibatalkan' },
};

export const ORDER_TABS = [
  { key: 'active', label: 'Berjalan', match: s => ['pending', 'processed', 'shipped', 'disputed'].includes(s) },
  { key: 'delivered', label: 'Selesai', match: s => s === 'delivered' },
  { key: 'cancelled', label: 'Dibatalkan', match: s => s === 'cancelled' },
  { key: 'all', label: 'Semua', match: () => true },
];

export const DELIVERY = { meetup: 'COD / ketemuan', courier: 'Kurir Veteran Store', delivery: 'Diantar penjual' };
export const PAYMENT_STATUS = {
  unpaid: ['Belum dibayar', 'badge-gold'],
  submitted: ['Menunggu dicek penjual', 'badge-blue'],
  rejected: ['Belum diterima penjual', 'badge-red'],
  paid: ['Lunas', 'badge-green'],
};
export const PAYMENT = { cash: 'Tunai saat barang diterima', transfer: 'Transfer / e-wallet ke penjual' };
