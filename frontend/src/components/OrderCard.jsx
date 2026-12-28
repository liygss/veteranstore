import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ORDER_STATUS } from './orderConfig';

const STEPS = ['pending', 'processed', 'shipped', 'delivered'];
const STEP_LABELS = ['Dipesan', 'Diterima', 'Dikirim', 'Selesai'];

// Apa yang perlu dilakukan selanjutnya, dilihat dari sisi pembeli / penjual
const HINTS = {
  buyer: {
    pending: 'Menunggu penjual menerima pesananmu.',
    processed: 'Penjual menerima pesananmu. Hubungi penjual untuk atur COD atau pengiriman.',
    shipped: 'Barang sedang dikirim / siap COD. Konfirmasi setelah barang kamu terima.',
    delivered: 'Transaksi selesai. Terima kasih!',
    cancelled: 'Pesanan dibatalkan.',
  },
  seller: {
    pending: 'Pesanan baru! Terima jika barang masih ada, atau tolak.',
    processed: 'Hubungi pembeli untuk atur COD atau pengiriman, lalu tandai sudah dikirim.',
    shipped: 'Menunggu pembeli mengonfirmasi barang sudah diterima.',
    delivered: 'Selesai. Barang sudah terjual.',
    cancelled: 'Pesanan dibatalkan. Stok barang sudah dikembalikan.',
  },
};

// Tombol aksi per peran & status. Admin dapat semua aksi.
const ACTIONS = {
  buyer: {
    pending: [{ action: 'cancel', label: 'Batalkan', style: 'danger', confirm: 'Batalkan pesanan ini?' }],
    processed: [{ action: 'complete', label: 'Barang Sudah Diterima', style: 'primary', confirm: 'Konfirmasi barang sudah kamu terima? Transaksi akan selesai.' }],
    shipped: [{ action: 'complete', label: 'Barang Sudah Diterima', style: 'primary', confirm: 'Konfirmasi barang sudah kamu terima? Transaksi akan selesai.' }],
  },
  seller: {
    pending: [
      { action: 'reject', label: 'Tolak', style: 'danger', confirm: 'Tolak pesanan ini? Stok barang akan dikembalikan.' },
      { action: 'accept', label: 'Terima Pesanan', style: 'primary' },
    ],
    processed: [
      { action: 'reject', label: 'Batalkan', style: 'danger', confirm: 'Batalkan pesanan ini? Stok barang akan dikembalikan.' },
      { action: 'ship', label: 'Tandai Dikirim / Siap COD', style: 'primary' },
    ],
  },
};

// Status hasil tiap aksi (sama dengan aturan di backend/routes/orders.js)
const ACTION_RESULT = { accept: 'processed', reject: 'cancelled', ship: 'shipped', cancel: 'cancelled', complete: 'delivered' };

const BUTTON_STYLE = {
  primary: { className: 'text-white', style: { background: 'linear-gradient(135deg, #16210F, #2D4A1A)' } },
  danger: { className: 'text-red-500 bg-red-50/80 hover:bg-red-100', style: {} },
};

const Party = ({ label, user }) => {
  if (!user) return null;
  return (
    <div className="text-xs">
      <span className="text-gray-400">{label}: </span>
      <span className="font-bold text-ink">{user.name}</span>
      {user.email && (
        <a href={`mailto:${user.email}`} onClick={e => e.stopPropagation()} className="text-primary font-semibold hover:underline ml-1.5">
          {user.email}
        </a>
      )}
    </div>
  );
};

/**
 * view: 'buyer' (Pesanan Saya) | 'seller' (Toko Saya) | 'admin'
 */
const OrderCard = ({ order, view, onChanged }) => {
  const { orderAction, showToast } = useApp();
  const [busy, setBusy] = useState(false);
  const cfg = ORDER_STATUS[order.status] || ORDER_STATUS.pending;
  const stepIndex = STEPS.indexOf(order.status);

  const actions = view === 'admin'
    ? [...(ACTIONS.seller[order.status] || []), ...(ACTIONS.buyer[order.status] || [])]
        .filter((a, i, arr) => arr.findIndex(b => b.action === a.action) === i)
    : (ACTIONS[view]?.[order.status] || []);

  const run = async ({ action, confirm }) => {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true);
    const ok = await orderAction(order.id, action);
    setBusy(false);
    if (ok) {
      showToast(`Status pesanan: ${ORDER_STATUS[ACTION_RESULT[action]].label}`);
      onChanged?.();
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100/80 shadow-soft relative overflow-hidden">
      <div className="absolute top-0 left-0 bottom-0 w-[3px]" style={{ background: cfg.bar }}></div>

      <div className="ml-2 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs text-gray-400 font-medium">
            #{order.id?.slice(0, 8)} &middot; {new Date(order.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' })}
          </div>
          <span className={`${cfg.badge} flex items-center gap-1 whitespace-nowrap`}>
            <i className={`fa-solid ${cfg.icon} text-[8px]`}></i>
            {cfg.label}
          </span>
        </div>

        {stepIndex >= 0 && (
          <div className="flex items-center gap-1.5">
            {STEPS.map((s, i) => (
              <div key={s} className="flex-1">
                <div className={`h-1.5 rounded-full ${i <= stepIndex ? '' : 'bg-gray-100'}`}
                  style={i <= stepIndex ? { background: 'linear-gradient(90deg, #486C26, #C9A44C)' } : {}}></div>
                <p className={`text-[10px] mt-1 font-semibold ${i <= stepIndex ? 'text-primary' : 'text-gray-300'}`}>{STEP_LABELS[i]}</p>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-1.5">
          {order.items.map((item, i) => (
            <div key={item.productId || i} className="flex items-center justify-between gap-3 text-sm">
              <span className="font-bold text-ink truncate">
                {item.name || 'Barang'} <span className="text-gray-400 font-semibold">&times;{item.qty || 1}</span>
              </span>
              <span className="text-gray-500 whitespace-nowrap price-num">Rp {((item.price || 0) * (item.qty || 1)).toLocaleString('id-ID')}</span>
            </div>
          ))}
          <div className="flex items-center justify-between pt-2 border-t border-gray-50">
            <span className="text-xs text-gray-400 font-semibold">{order.items.reduce((n, i) => n + (i.qty || 1), 0)} barang</span>
            <span className="font-extrabold gradient-text price-num">Rp {(order.total || 0).toLocaleString('id-ID')}</span>
          </div>
        </div>

        <div className="space-y-1.5 bg-gray-50/80 rounded-xl p-3">
          {view !== 'buyer' && <Party label="Pembeli" user={order.buyer} />}
          {view !== 'seller' && <Party label="Penjual" user={order.seller} />}
          {order.shipping_address && (
            <div className="text-xs">
              <span className="text-gray-400">Alamat / COD & kontak: </span>
              <span className="text-ink whitespace-pre-line">{order.shipping_address}</span>
            </div>
          )}
        </div>

        {view !== 'admin' && (
          <p className="text-xs text-gray-500 flex items-start gap-2">
            <i className="fa-solid fa-circle-info text-gold-dark/70 mt-0.5"></i>
            {HINTS[view][order.status]}
          </p>
        )}

        {actions.length > 0 && (
          <div className="flex flex-wrap justify-end gap-2">
            {actions.map(a => (
              <button key={a.action} disabled={busy} onClick={() => run(a)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all hover:opacity-90 disabled:opacity-50 ${BUTTON_STYLE[a.style].className}`}
                style={BUTTON_STYLE[a.style].style}>
                {a.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderCard;
