import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useApp } from '../context/useApp';
import useFetch from '../hooks/useFetch';
import { canCheckPayment } from '../orderRules';
import { rupiah } from '../utils';
import OfferList from './OfferList';
import OrderList from './OrderList';
import PushPrompt from './ui/PushPrompt';
import ProductImage from './ui/ProductImage';
import { Empty, LoadError, Loading } from './ui/States';

const PRODUCT_STATUS = {
  active: ['Tampil', 'badge-green'],
  reserved: ['Dipesan', 'badge-gold'],
  sold: ['Habis', 'badge-red'],
  inactive: ['Disembunyikan', 'badge-gray'],
};

// Disimpan saat Enter atau keluar dari kolom
const StockEditor = ({ product, onSave }) => {
  const [value, setValue] = useState(String(product.stock));
  const save = async () => {
    const stock = Number(value);
    if (value === '' || !Number.isInteger(stock) || stock < 0 || stock === product.stock || !(await onSave(stock))) setValue(String(product.stock));
  };
  return (
    <label className="flex items-center gap-2 text-sm text-muted">Stok
      <input type="number" min="0" max="999" value={value} onChange={e => setValue(e.target.value)} onBlur={save}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} className="input w-20" />
    </label>
  );
};

const SellerDashboard = () => {
  const { attempt, currentUser } = useApp();
  const products = useFetch('/products/mine');
  const orders = useFetch('/orders/seller');
  const offers = useFetch('/offers/seller');
  const reload = () => { products.reload(); orders.reload(); };

  if (products.loading || orders.loading) return <Loading text="Memuat toko..." />;
  if (products.error || orders.error) return <div className="page"><LoadError message={products.error || orders.error} onRetry={reload} /></div>;

  const change = async (p, changes, message) => {
    const ok = await attempt(() => api.put(`/products/${p.id}`, changes), message);
    products.reload();
    return ok;
  };
  const remove = async (p) => {
    if (!window.confirm(`Hapus "${p.name}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    if (await attempt(() => api.delete(`/products/${p.id}`), 'Barang dihapus')) products.reload();
  };

  const done = orders.data.filter(o => o.status === 'delivered');
  const waiting = orders.data.filter(o => o.status === 'pending' || canCheckPayment(o, 'seller')).length;
  const missing = [!currentUser.phone && 'nomor WhatsApp', !currentUser.payment_info && 'rekening atau e-wallet', !currentUser.pickup_address && 'alamat jemput'].filter(Boolean);

  return (
    <div className="page max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Toko saya</h1>
          <p className="text-sm text-muted mt-1">
            {done.length > 0 ? `${done.length} pesanan selesai, total ${rupiah(done.reduce((s, o) => s + o.total, 0))}. ` : ''}
            <Link to={`/toko/${currentUser.id}`} className="link">Lihat tampilan toko</Link>
          </p>
        </div>
        <Link to="/jual" className="btn-gold"><i className="fa-solid fa-plus" aria-hidden="true"></i>Jual barang</Link>
      </div>
      {missing.length > 0 && (
        <p className="card border-gold p-4 mt-5 text-sm">Lengkapi {missing.join(', ')} di profil supaya kamu bisa menerima semua jenis pesanan. <Link to="/profile" className="link">Buka profil</Link></p>
      )}

      <PushPrompt className="mt-5" text="Pesanan batal otomatis jika tidak dijawab 3 hari. Nyalakan supaya kamu langsung tahu, walau website ditutup." />

      {offers.data?.length > 0 && (
        <section className="mt-8" aria-labelledby="tawaran">
          <h2 id="tawaran" className="section-title mb-4">Tawaran harga</h2>
          <OfferList offers={offers.data} view="seller" onChanged={offers.reload} />
        </section>
      )}

      <section className="mt-8" aria-labelledby="masuk">
        <h2 id="masuk" className="section-title mb-4">Pesanan masuk {waiting > 0 && <span className="badge-gold ml-1 align-middle">{waiting} perlu dijawab</span>}</h2>
        <OrderList orders={orders.data} view="seller" onChanged={reload}
          empty={<p className="card p-6 text-sm text-muted text-center">Tidak ada pesanan di sini. Kamu akan dapat notifikasi saat ada yang memesan.</p>} />
      </section>

      <section className="mt-10" aria-labelledby="barang">
        <h2 id="barang" className="section-title mb-4">Barang saya ({products.data.length})</h2>
        {products.data.length === 0
          ? <Empty icon="fa-tag" title="Belum ada barang" text="Foto barangmu, isi harga, dan barang langsung tampil di katalog." to="/jual" action="Jual barang pertama" />
          : (
            <ul className="card divide-y divide-line">
              {products.data.map(p => {
                const [label, badge] = PRODUCT_STATUS[p.status];
                const hidden = p.status === 'inactive';
                return (
                  <li key={p.id} className="p-4 flex flex-wrap items-center gap-3">
                    <ProductImage src={p.images?.[0]} className="w-16 h-16 rounded-lg shrink-0" />
                    <div className="flex-1 min-w-40">
                      <Link to={`/product/${p.id}`} className="text-sm font-medium line-clamp-2 hover:underline">{p.name}</Link>
                      <p className="flex flex-wrap items-center gap-2 mt-1"><span className="price text-sm">{rupiah(p.price)}</span><span className={badge}>{label}</span></p>
                    </div>
                    <StockEditor key={p.stock} product={p} onSave={stock => change(p, { stock }, 'Stok disimpan')} />
                    <div className="flex ml-auto">
                      <Link to={`/jual/${p.id}`} className="btn-icon" aria-label={`Ubah ${p.name}`} title="Ubah"><i className="fa-solid fa-pen" aria-hidden="true"></i></Link>
                      <button onClick={() => change(p, { status: hidden ? 'active' : 'inactive' }, hidden ? 'Barang ditampilkan' : 'Barang disembunyikan')}
                        className="btn-icon" aria-label={`${hidden ? 'Tampilkan' : 'Sembunyikan'} ${p.name}`} title={hidden ? 'Tampilkan' : 'Sembunyikan'}>
                        <i className={`fa-solid ${hidden ? 'fa-eye' : 'fa-eye-slash'}`} aria-hidden="true"></i>
                      </button>
                      <button onClick={() => remove(p)} className="btn-icon hover:text-red-700" aria-label={`Hapus ${p.name}`} title="Hapus"><i className="fa-solid fa-trash-can" aria-hidden="true"></i></button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
      </section>
    </div>
  );
};

export default SellerDashboard;
