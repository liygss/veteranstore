import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useApp } from '../context/useApp';
import { DELIVERY, ORDER_STATUS, PAYMENT, PAYMENT_STATUS } from '../constants';
import { canCheckPayment, canPay, getActions, getHint } from '../orderRules';
import { formatDate, rupiah } from '../utils';
import Modal from './ui/Modal';
import ProductImage from './ui/ProductImage';
import Stars from './ui/Stars';

/** item: satu entri dari getActions(). onSubmit(alasan) */
export const ActionModal = ({ item, onSubmit, onClose }) => {
  const [reason, setReason] = useState('');
  return (
    <Modal title={item.label} onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); onSubmit(reason); }}>
        {item.confirm && <p className="text-sm">{item.confirm}</p>}
        {item.reason && (
          <>
            <label htmlFor="action-reason" className="label mt-3">{item.reason} <span className="font-normal text-muted">(akan dilihat pihak lain)</span></label>
            <textarea id="action-reason" required maxLength={300} rows={3} value={reason} onChange={e => setReason(e.target.value)} className="input" />
          </>
        )}
        <button className={`${item.danger ? 'btn-danger' : 'btn-primary'} w-full mt-4`}>{item.label}</button>
      </form>
    </Modal>
  );
};

const ReviewModal = ({ orderId, onDone, onClose }) => {
  const { attempt } = useApp();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (await attempt(() => api.post(`/orders/${orderId}/review`, { rating, comment }), 'Ulasan terkirim')) onDone();
  };
  return (
    <Modal title="Ulas penjual" onClose={onClose}>
      <form onSubmit={submit}>
        <fieldset>
          <legend className="label">Bagaimana transaksinya?</legend>
          <div className="flex">
            {[1, 2, 3, 4, 5].map(n => (
              <label key={n} className="w-11 h-11 flex items-center justify-center text-2xl cursor-pointer rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-primary">
                <input type="radio" name="rating" required value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n} bintang`} />
                <i className={`fa-solid fa-star ${n <= rating ? 'text-gold' : 'text-[#C9CCC2]'}`} aria-hidden="true"></i>
              </label>
            ))}
          </div>
        </fieldset>
        <label htmlFor="comment" className="label mt-3">Komentar <span className="font-normal text-muted">(opsional)</span></label>
        <textarea id="comment" maxLength={1000} rows={3} value={comment} onChange={e => setComment(e.target.value)} className="input" />
        <button disabled={!rating} className="btn-primary w-full mt-4">Kirim ulasan</button>
      </form>
    </Modal>
  );
};

const Contact = ({ label, user, phone }) => user && (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
    <span className="text-muted">{label}</span>
    <Link to={`/toko/${user.id}`} className="font-semibold hover:underline">{user.name}</Link>
    <Link to={`/chat/${user.id}`} className="link">Chat</Link>
    {phone && <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer" className="link">WhatsApp</a>}
  </div>
);

/** view: 'buyer' | 'seller' | 'admin'. detail: dipakai di halaman detail, bukan di daftar */
const OrderCard = ({ order, view, onChanged, detail = false }) => {
  const { attempt } = useApp();
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState(null);
  const status = ORDER_STATUS[order.status];
  const actions = getActions(order, view);
  const hint = getHint(order, view);
  const canReview = view === 'buyer' && order.status === 'delivered' && !order.review && order.seller;
  const paymentStep = canPay(order, view) ? 'Bayar' : canCheckPayment(order, view) ? 'Cek pembayaran' : null;

  // Pesan siap kirim, supaya penjual yang sedang tidak membuka website tetap tahu
  const nudge = view === 'buyer' && order.status === 'pending' && order.seller?.phone
    && `https://wa.me/${order.seller.phone}?text=${encodeURIComponent(`Halo ${order.seller.name}, aku memesan ${order.items.map(i => `${i.name} (${i.qty}x)`).join(', ')} di Veteran Store, total ${rupiah(order.total)}. Tolong dicek ya: ${window.location.origin}/orders/${order.id}`)}`;

  const run = async (action, extra) => {
    setBusy(true);
    const ok = await attempt(() => api.put(`/orders/${order.id}/action`, { action, ...extra }), 'Status pesanan diperbarui');
    setBusy(false);
    onChanged();
    return ok;
  };

  return (
    <article className="card p-4 md:p-5">
      <header className="flex items-center justify-between gap-3 text-xs text-muted">
        <span>{formatDate(order.created_at)} · #{order.id.slice(0, 8)}</span>
        <span className={status.badge}><i className={`fa-solid ${status.icon}`} aria-hidden="true"></i>{status.label}</span>
      </header>

      <ul className="mt-3 space-y-3">
        {order.items.map(item => (
          <li key={item.productId} className="flex items-center gap-3 text-sm">
            <ProductImage src={item.image} className="w-14 h-14 rounded-lg shrink-0" />
            <div className="flex-1 min-w-0">
              <Link to={`/product/${item.productId}`} className="font-medium line-clamp-2 hover:underline">{item.name}</Link>
              <p className="text-muted">{item.qty} x {rupiah(item.price)}</p>
            </div>
          </li>
        ))}
      </ul>
      {order.shipping_fee > 0 && <p className="flex justify-between text-sm text-muted mt-4">Ongkir <span>{rupiah(order.shipping_fee)}</span></p>}
      <p className="flex justify-between items-baseline border-t border-line mt-4 pt-3 text-sm">
        Total <span className="price text-base">{rupiah(order.total)}</span>
      </p>

      {order.courier_fee > 0 && <p className="flex justify-between gap-3 text-sm mt-1">Ongkir kurir <span className="text-right"><span className="price">{rupiah(order.courier_fee)}</span> <span className="text-muted">dibayar pembeli ke kurir</span></span></p>}

      <div className="bg-bg-custom rounded-lg p-3 mt-3 text-sm space-y-1.5 wrap-anywhere">
        {view !== 'buyer' && <Contact label="Pembeli" user={order.buyer} phone={order.buyer_phone} />}
        {view !== 'seller' && <Contact label="Penjual" user={order.seller} phone={order.seller?.phone} />}
        <Contact label="Kurir" user={order.courier} phone={order.courier?.phone} />
        {order.pickup_address && view !== 'buyer' && <p><span className="text-muted">Jemput di:</span> {order.pickup_address}</p>}
        <p><span className="text-muted">{DELIVERY[order.delivery_method]}{order.courier_zone && `, ${order.courier_zone}`}:</span> {order.shipping_address}</p>
        <p><span className="text-muted">Bayar:</span> {PAYMENT[order.payment_method]}{order.payment_method === 'transfer' && !['pending', 'cancelled'].includes(order.status) && ` (${PAYMENT_STATUS[order.payment_status][0].toLowerCase()})`}</p>
        {order.note && <p><span className="text-muted">Catatan:</span> {order.note}</p>}
        {order.status === 'disputed' && <p className="text-red-800"><span className="font-semibold">Masalah:</span> {order.dispute_reason}</p>}
        {order.status === 'cancelled' && order.cancel_reason && <p className="text-red-800"><span className="font-semibold">Alasan batal:</span> {order.cancel_reason}</p>}
      </div>

      {hint && <p className="text-sm text-muted mt-3">{hint}</p>}
      {order.review && (
        <div className="mt-3 text-sm"><Stars value={order.review.rating} />{order.review.comment && <p className="mt-1 wrap-anywhere">{order.review.comment}</p>}</div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 mt-4 empty:hidden">
        {!detail && <Link to={`/orders/${order.id}`} className={paymentStep ? 'btn-primary order-last' : 'btn-outline'}>{paymentStep || 'Lihat detail'}</Link>}
        {nudge && <a href={nudge} target="_blank" rel="noreferrer" className="btn-outline"><i className="fa-brands fa-whatsapp" aria-hidden="true"></i>Kabari penjual</a>}
        {actions.map(a => (
          <button key={a.action} disabled={busy} onClick={() => (a.reason || a.confirm ? setModal(a) : run(a.action))} className={a.danger ? 'btn-danger' : 'btn-primary'}>{a.label}</button>
        ))}
        {canReview && <button onClick={() => setModal('review')} className="btn-primary">Beri ulasan</button>}
      </div>
      {modal === 'review' && <ReviewModal orderId={order.id} onClose={() => setModal(null)} onDone={() => { setModal(null); onChanged(); }} />}
      {modal?.action && <ActionModal item={modal} onSubmit={reason => { setModal(null); run(modal.action, { reason }); }} onClose={() => setModal(null)} />}
    </article>
  );
};

export default OrderCard;
