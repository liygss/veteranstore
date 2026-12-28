// Konfigurasi status pesanan, dipakai OrderCard, Orders, SellerDashboard, AdminDashboard

export const ORDER_STATUS = {
  pending:   { badge: 'badge-yellow', icon: 'fa-clock',        label: 'Menunggu Penjual', bar: 'linear-gradient(180deg, #C9A44C, #B08D3E)' },
  processed: { badge: 'badge-blue',   icon: 'fa-handshake',    label: 'Diterima Penjual', bar: 'linear-gradient(180deg, #3B82F6, #2563EB)' },
  shipped:   { badge: 'badge-purple', icon: 'fa-truck',        label: 'Dikirim / Siap COD', bar: 'linear-gradient(180deg, #A855F7, #7C3AED)' },
  delivered: { badge: 'badge-green',  icon: 'fa-check-circle', label: 'Selesai',          bar: 'linear-gradient(180deg, #22C55E, #16A34A)' },
  cancelled: { badge: 'badge-red',    icon: 'fa-xmark-circle', label: 'Dibatalkan',       bar: 'linear-gradient(180deg, #EF4444, #DC2626)' },
};

export const ORDER_TABS = [
  { key: 'active', label: 'Berjalan', match: s => ['pending', 'processed', 'shipped'].includes(s) },
  { key: 'delivered', label: 'Selesai', match: s => s === 'delivered' },
  { key: 'cancelled', label: 'Dibatalkan', match: s => s === 'cancelled' },
  { key: 'all', label: 'Semua', match: () => true },
];
