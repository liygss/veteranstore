import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useApp } from '../context/useApp';
import { formatTime, rupiah } from '../utils';
import PriceModal from './ui/PriceModal';
import ProductImage from './ui/ProductImage';

const STATUS = {
  buyer: { pending: 'Menunggu jawaban penjual', countered: 'Penjual membalas dengan harga ini', accepted: 'Disetujui penjual' },
  seller: { pending: 'Perlu dijawab', countered: 'Menunggu jawaban pembeli' },
};

/** Tawaran harga yang masih berjalan. view: 'buyer' | 'seller' */
const OfferList = ({ offers, view, onChanged }) => {
  const { attempt } = useApp();
  const [countering, setCountering] = useState(null);
  const [busy, setBusy] = useState(false);
  const myTurn = view === 'seller' ? 'pending' : 'countered';

  const answer = async (offer, action, price) => {
    setBusy(true);
    const ok = await attempt(() => api.put(`/offers/${offer.id}`, { action, price }), 'Jawaban terkirim');
    setBusy(false);
    // Saat gagal, dialog harga tetap terbuka supaya angkanya bisa diperbaiki
    if (ok || action !== 'counter') onChanged();
    return ok;
  };

  return (
    <>
      <ul className="card divide-y divide-line">
        {offers.map(o => (
          <li key={o.id} className="p-4 flex flex-wrap items-center gap-3">
            <ProductImage src={o.product.images?.[0]} className="w-14 h-14 rounded-lg shrink-0" />
            <div className="flex-1 min-w-48 text-sm">
              <Link to={`/product/${o.product.id}`} className="font-medium line-clamp-2 hover:underline">{o.product.name}</Link>
              <p><span className="price">{rupiah(o.price)}</span> <span className="text-muted">dari {rupiah(o.product.price)}</span></p>
              <p className="text-muted">
                {o.buyer && <><Link to={`/chat/${o.buyer.id}?product=${o.product.id}`} className="link">{o.buyer.name}</Link> · </>}
                {STATUS[view][o.status]} · {formatTime(o.updated_at)}
              </p>
            </div>
            {o.status === myTurn && (
              <div className="flex flex-wrap gap-2 ml-auto">
                <button disabled={busy} onClick={() => answer(o, 'reject')} className="btn-danger px-4">Tolak</button>
                {view === 'seller' && <button disabled={busy} onClick={() => setCountering(o)} className="btn-outline px-4">Balas harga</button>}
                <button disabled={busy} onClick={() => answer(o, 'accept')} className="btn-primary px-4">Setuju</button>
              </div>
            )}
            {o.status === 'accepted' && <Link to={`/product/${o.product.id}`} className="btn-primary px-4 ml-auto">Beli</Link>}
          </li>
        ))}
      </ul>
      {countering && (
        <PriceModal title="Balas dengan harga lain" label="Harga darimu (Rp per barang)" submitLabel="Kirim harga"
          hint={`Di antara ${rupiah(countering.price)} dan ${rupiah(countering.product.price)}.`}
          onSubmit={price => answer(countering, 'counter', price)} onClose={() => setCountering(null)} />
      )}
    </>
  );
};

export default OfferList;
