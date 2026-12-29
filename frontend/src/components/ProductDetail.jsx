import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useApp } from '../context/useApp';
import useFetch from '../hooks/useFetch';
import { formatDate, formatDateTime, productsUrl, rupiah } from '../utils';
import Avatar from './ui/Avatar';
import FavoriteButton from './ui/FavoriteButton';
import Modal from './ui/Modal';
import PriceModal from './ui/PriceModal';
import ProductImage from './ui/ProductImage';
import PushPrompt from './ui/PushPrompt';
import QtyInput from './ui/QtyInput';
import { Empty, LoadError, Loading } from './ui/States';

const ReportModal = ({ productId, onClose }) => {
  const { attempt } = useApp();
  const [reason, setReason] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (await attempt(() => api.post(`/products/${productId}/report`, { reason }), 'Laporan terkirim ke admin')) onClose();
  };
  return (
    <Modal title="Laporkan barang" onClose={onClose}>
      <form onSubmit={submit}>
        <label htmlFor="reason" className="label">Apa masalahnya?</label>
        <textarea id="reason" required maxLength={500} rows={4} value={reason} onChange={e => setReason(e.target.value)} className="input"
          placeholder="Misalnya: barang palsu, penipuan, atau dilarang dijual" />
        <button className="btn-danger w-full mt-4">Kirim laporan</button>
      </form>
    </Modal>
  );
};

const OFFER_TEXT = {
  pending: 'Menunggu jawaban penjual.',
  countered: 'Harga balasan dari penjual.',
  accepted: 'Disetujui penjual. Harga ini otomatis dipakai saat kamu memesan.',
  rejected: 'Ditolak penjual. Kamu bisa menawar lagi dengan harga lain.',
};

const Offer = ({ product, onChanged, loginFirst }) => {
  const { attempt, currentUser, refreshCart } = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const offer = product.my_offer;
  const canOffer = product.negotiable && (!offer || ['countered', 'rejected'].includes(offer.status));

  const send = async (price) => {
    const ok = await attempt(() => api.post('/offers', { productId: product.id, price }), 'Tawaran terkirim ke penjual');
    if (ok) onChanged();
    return ok;
  };
  const answer = async (action) => {
    setBusy(true);
    await attempt(() => api.put(`/offers/${offer.id}`, { action }), action === 'accept' ? 'Harga disetujui' : 'Harga ditolak');
    refreshCart().catch(console.error);
    setBusy(false);
    onChanged();
  };

  if (!offer && !canOffer) return null;
  return (
    <>
      {offer && (
        <div className="card p-4 text-sm">
          <p><span className="text-muted">Tawaran:</span> <span className="price">{rupiah(offer.price)}</span> <span className="text-muted">per barang</span></p>
          <p className="mt-1">{OFFER_TEXT[offer.status]}{offer.status === 'accepted' && ` Berlaku sampai ${formatDateTime(offer.expires_at)}.`}</p>
          {offer.status === 'countered' && (
            <div className="flex gap-2 mt-3">
              <button disabled={busy} onClick={() => answer('reject')} className="btn-danger px-4">Tolak</button>
              <button disabled={busy} onClick={() => answer('accept')} className="btn-primary px-4">Setuju {rupiah(offer.price)}</button>
            </div>
          )}
        </div>
      )}
      {canOffer && <button onClick={() => (currentUser ? setOpen(true) : loginFirst())} className="btn-outline w-full"><i className="fa-solid fa-hand-holding-dollar" aria-hidden="true"></i>{offer ? 'Tawar lagi' : 'Tawar harga'}</button>}
      {open && <PriceModal title="Tawar harga" label="Tawaranmu (Rp per barang)" hint={`Harga sekarang ${rupiah(product.price)}. Kalau disetujui, harganya berlaku 48 jam.`}
        submitLabel="Kirim tawaran" onSubmit={send} onClose={() => setOpen(false)} />}
    </>
  );
};

const Detail = ({ product, onChanged }) => {
  const navigate = useNavigate();
  const { cart, addToCart, currentUser, showToast } = useApp();
  const [image, setImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [reporting, setReporting] = useState(false);

  const { seller, seller_stats: stats } = product;
  const isMine = !!currentUser && currentUser.id === product.seller_id;
  const inCart = cart.find(i => i.product_id === product.id)?.qty || 0;
  const available = product.status === 'active';
  const maxQty = Math.max(0, product.stock - inCart);
  const loginFirst = () => navigate(`/login?next=/product/${product.id}`);

  const add = async () => {
    if (!currentUser) return loginFirst();
    if (await addToCart(product.id, qty)) setQty(1);
  };
  const buyNow = async () => {
    if (!currentUser) return loginFirst();
    if (inCart > 0 || await addToCart(product.id, qty, null)) navigate(`/cart?buy=${product.id}`);
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: product.name, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        showToast('Tautan disalin');
      }
    } catch { /* pengguna membatalkan */ }
  };

  return (
    <div className="page">
      <nav aria-label="Lokasi" className="text-sm text-muted mb-4 truncate">
        <Link to="/products" className="hover:underline">Semua barang</Link>
        <span aria-hidden="true"> / </span>
        <Link to={productsUrl({ category: product.category })} className="hover:underline">{product.category}</Link>
      </nav>

      <div className="grid md:grid-cols-2 gap-6 lg:gap-10">
        <div>
          <ProductImage key={image} src={product.images[image]} alt={product.name} className="w-full aspect-square rounded-xl border border-line" />
          {product.images.length > 1 && (
            <div className="flex gap-2 mt-3 overflow-x-auto p-1">
              {product.images.map((src, i) => (
                <button key={src} onClick={() => setImage(i)} aria-label={`Lihat foto ${i + 1}`} aria-pressed={i === image}
                  className={`shrink-0 rounded-lg overflow-hidden border-2 ${i === image ? 'border-primary' : 'border-transparent'}`}>
                  <ProductImage src={src} className="w-16 h-16" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="text-xl md:text-2xl font-bold leading-snug wrap-anywhere">{product.name}</h1>
          <p className="price text-3xl text-primary-dark mt-3">{rupiah(product.price)}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm mt-4">
            <dt className="text-muted">Kondisi</dt><dd className="font-medium">{product.condition}</dd>
            {product.size && <><dt className="text-muted">Ukuran</dt><dd className="font-medium">{product.size}</dd></>}
            <dt className="text-muted">Stok</dt><dd className="font-medium">{product.stock > 0 ? product.stock : 'Habis'}{inCart > 0 && ` (${inCart} di keranjangmu)`}</dd>
            {product.sold_count > 0 && <><dt className="text-muted">Terjual</dt><dd className="font-medium">{product.sold_count}</dd></>}
            {seller?.self_delivery && <><dt className="text-muted">Antar</dt><dd className="font-medium">Bisa diantar penjual, {seller.delivery_fee > 0 ? `ongkir ${rupiah(seller.delivery_fee)}` : 'gratis ongkir'}</dd></>}
            <dt className="text-muted">Dipasang</dt><dd className="font-medium">{formatDate(product.created_at)}</dd>
          </dl>

          <div className="mt-6 space-y-3">
            {isMine ? (
              <>
                <Link to={`/jual/${product.id}`} className="btn-primary w-full"><i className="fa-solid fa-pen" aria-hidden="true"></i>Ubah barang ini</Link>
                <PushPrompt text="Barangmu sudah tampil. Nyalakan notifikasi supaya kamu tahu saat ada yang chat, menawar, atau memesan." />
              </>
            ) : !available ? (
              <p className="card p-4 text-sm font-medium text-center">Stok barang ini sedang habis. Simpan ke favorit untuk dicek lagi nanti.</p>
            ) : (
              <>
                {maxQty > 1 && <div className="flex items-center gap-3"><span className="text-sm font-semibold">Jumlah</span><QtyInput value={Math.min(qty, maxQty)} max={maxQty} onChange={setQty} /></div>}
                <div className="flex gap-3">
                  <button onClick={add} disabled={maxQty === 0} className="btn-outline flex-1"><i className="fa-solid fa-cart-plus" aria-hidden="true"></i>{maxQty === 0 ? 'Sudah di keranjang' : 'Keranjang'}</button>
                  <button onClick={buyNow} className="btn-primary flex-1">Beli sekarang</button>
                </div>
                <Offer product={product} onChanged={onChanged} loginFirst={loginFirst} />
              </>
            )}
            <div className="flex items-center gap-2">
              {!isMine && <FavoriteButton productId={product.id} className="border border-line" />}
              <button onClick={share} className="btn-icon border border-line bg-white" aria-label="Bagikan"><i className="fa-solid fa-share-nodes" aria-hidden="true"></i></button>
              {!isMine && <button onClick={() => (currentUser ? setReporting(true) : loginFirst())} className="text-sm text-muted hover:text-red-700 hover:underline ml-auto min-h-11">Laporkan barang</button>}
            </div>
          </div>

          {seller && (
            <div className="card p-4 mt-5 flex flex-wrap items-center gap-3">
              <Avatar user={seller} className="w-12 h-12" />
              <div className="flex-1 min-w-0">
                <Link to={`/toko/${seller.id}`} className="font-semibold hover:underline block truncate">{seller.name}</Link>
                <p className="text-xs text-muted">
                  {stats?.rating_count > 0 ? <><i className="fa-solid fa-star text-gold" aria-hidden="true"></i> {stats.rating_avg} dari {stats.rating_count} ulasan</> : 'Belum ada ulasan'}
                  {seller.faculty && ` · ${seller.faculty}`}
                </p>
              </div>
              {!isMine && <Link to={`/chat/${seller.id}?product=${product.id}`} className="btn-outline px-4"><i className="fa-solid fa-comment-dots" aria-hidden="true"></i>Chat</Link>}
            </div>
          )}
        </div>
      </div>

      <section className="mt-8 max-w-3xl">
        <h2 className="section-title mb-2">Deskripsi</h2>
        <p className="text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">{product.description}</p>
      </section>
      {reporting && <ReportModal productId={product.id} onClose={() => setReporting(false)} />}
    </div>
  );
};

const ProductDetail = () => {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(`/products/${id}`);
  if (loading) return <Loading text="Memuat barang..." />;
  if (!data) {
    return <div className="page">{error === 'Barang tidak ditemukan' || error === 'Data tidak ditemukan'
      ? <Empty icon="fa-box-open" title="Barang tidak ditemukan" text="Barang ini sudah dihapus atau disembunyikan penjualnya." to="/products" action="Lihat barang lain" />
      : <LoadError message={error} onRetry={reload} />}</div>;
  }
  return <Detail key={data.id} product={data} onChanged={reload} />;
};

export default ProductDetail;
