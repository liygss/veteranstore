import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useApp } from '../context/useApp';
import useFetch from '../hooks/useFetch';
import { PAYMENT_STATUS } from '../constants';
import { canCheckPayment, canPay, EVENTS } from '../orderRules';
import { compressImage, formatDateTime, rupiah } from '../utils';
import OrderCard, { ActionModal } from './OrderCard';
import { LoadError, Loading } from './ui/States';

const PaymentPanel = ({ order, onChanged }) => {
  const { attempt, showToast } = useApp();
  const fileInput = useRef(null);
  const [proof, setProof] = useState(null);
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [label, badge] = PAYMENT_STATUS[order.payment_status];
  const paying = canPay(order, order.view);

  const run = async (action, extra, message) => {
    setRejecting(false);
    setBusy(true);
    const ok = await attempt(() => api.put(`/orders/${order.id}/action`, { action, ...extra }), message);
    setBusy(false);
    if (ok) setProof(null);
    onChanged();
  };
  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      setProof(await compressImage(file));
    } catch {
      showToast('Foto tidak bisa dibaca. Pakai JPG, PNG, atau WebP.');
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.payment_info);
      showToast('Rekening disalin');
    } catch {
      showToast('Tidak bisa menyalin. Salin manual, ya.');
    }
  };

  return (
    <section className="card p-4 md:p-5 mt-4" aria-labelledby="bayar">
      <div className="flex items-center justify-between gap-3">
        <h2 id="bayar" className="section-title">Pembayaran transfer</h2>
        <span className={badge}>{label}</span>
      </div>

      {order.view === 'buyer' && order.payment_info && (
        <div className="bg-bg-custom rounded-lg p-3 mt-3 text-sm">
          <div className="flex items-start justify-between gap-3">
            <p className="whitespace-pre-wrap wrap-anywhere"><span className="text-muted block">Transfer ke</span><span className="font-semibold">{order.payment_info}</span></p>
            <button onClick={copy} className="btn-icon shrink-0" aria-label="Salin rekening"><i className="fa-solid fa-copy" aria-hidden="true"></i></button>
          </div>
          <p className="mt-2"><span className="text-muted">Jumlah</span> <span className="price">{rupiah(order.total)}</span></p>
        </div>
      )}
      {paying && !order.payment_info && <p className="text-sm text-red-800 mt-3">Penjual belum mengisi rekening. Tanyakan lewat chat.</p>}

      {(proof || order.payment_proof_url) && (
        <figure className="mt-4">
          <a href={proof ? undefined : order.payment_proof_url} target="_blank" rel="noreferrer">
            <img src={proof || order.payment_proof_url} alt="Bukti transfer" className="max-h-72 rounded-lg border border-line" />
          </a>
          <figcaption className="hint">{proof ? 'Belum terkirim. Pastikan nominal dan tanggalnya terbaca.' : 'Bukti transfer. Hanya terlihat oleh pembeli, penjual, dan admin.'}</figcaption>
        </figure>
      )}

      {paying && (
        <div className="flex flex-wrap gap-2 mt-4">
          <button disabled={busy} onClick={() => fileInput.current.click()} className={proof ? 'btn-outline' : 'btn-primary'}>{proof ? 'Ganti foto' : 'Unggah bukti transfer'}</button>
          {proof && <button disabled={busy} onClick={() => run('pay', { proof }, 'Bukti transfer terkirim')} className="btn-primary">{busy ? 'Mengirim...' : 'Kirim bukti'}</button>}
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={pick} />
        </div>
      )}
      {canCheckPayment(order, order.view) && (
        <div className="flex flex-wrap justify-end gap-2 mt-4">
          <button disabled={busy} onClick={() => setRejecting(true)} className="btn-danger">Uang belum masuk</button>
          <button disabled={busy} onClick={() => run('confirm_payment', {}, 'Pembayaran dikonfirmasi')} className="btn-primary">Uang sudah masuk</button>
        </div>
      )}
      {rejecting && (
        <ActionModal item={{ label: 'Uang belum masuk', danger: true, reason: 'Jelaskan ke pembeli' }}
          onSubmit={reason => run('reject_payment', { reason }, 'Pembeli diberi tahu')} onClose={() => setRejecting(false)} />
      )}
    </section>
  );
};

const COURIER_EVENTS = ['pickup', 'drop', 'courier_fail'];

const Timeline = ({ order }) => {
  const who = (id) => (id === order.user_id ? order.buyer?.name : id === order.seller_id ? order.seller?.name : id ? 'Admin' : 'Sistem');
  return (
    <section className="card p-4 md:p-5 mt-4" aria-labelledby="riwayat">
      <h2 id="riwayat" className="section-title">Riwayat</h2>
      <ol className="mt-3 space-y-3 text-sm">
        {order.events.toReversed().map(e => (
          <li key={e.id} className="sm:grid sm:grid-cols-[9rem_1fr] gap-4">
            <time dateTime={e.created_at} className="text-muted block">{formatDateTime(e.created_at)}</time>
            <div className="wrap-anywhere">
              <p className="font-medium">{EVENTS[e.event] || e.event} <span className="font-normal text-muted">oleh {COURIER_EVENTS.includes(e.event) ? 'Kurir' : who(e.actor_id) || 'akun terhapus'}</span></p>
              {e.note && <p className="text-muted">{e.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
};

const BACK = { buyer: ['/orders', 'Pesanan saya'], seller: ['/seller', 'Toko saya'], admin: ['/admin', 'Dashboard admin'] };

const OrderDetail = () => {
  const { id } = useParams();
  const { data: order, loading, error, reload } = useFetch(`/orders/${id}`);
  if (loading) return <Loading text="Memuat pesanan..." />;
  if (error) return <div className="page max-w-3xl"><LoadError message={error} onRetry={reload} /></div>;
  const [to, label] = BACK[order.view];
  const showPayment = order.payment_method === 'transfer' && (order.payment_proof || !['pending', 'cancelled'].includes(order.status));
  return (
    <div className="page max-w-3xl">
      <Link to={to} className="link text-sm inline-flex items-center gap-2 min-h-11"><i className="fa-solid fa-arrow-left" aria-hidden="true"></i>{label}</Link>
      <h1 className="page-title mb-5">Detail pesanan</h1>
      <OrderCard order={order} view={order.view} onChanged={reload} detail />
      {showPayment && <PaymentPanel order={order} onChanged={reload} />}
      {order.courier_photo_url && (
        <section className="card p-4 md:p-5 mt-4" aria-labelledby="serah-terima">
          <h2 id="serah-terima" className="section-title mb-3">Foto serah terima</h2>
          <img src={order.courier_photo_url} alt="Barang saat diterima" className="max-h-72 rounded-lg border border-line" />
        </section>
      )}
      <Timeline order={order} />
    </div>
  );
};

export default OrderDetail;
