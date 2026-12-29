import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useApp } from '../context/useApp';
import useFetch from '../hooks/useFetch';
import { DELIVERY, PAYMENT } from '../constants';
import { errorMessage, rupiah } from '../utils';
import ProductImage from './ui/ProductImage';
import QtyInput from './ui/QtyInput';
import { Empty } from './ui/States';

const Choice = ({ name, options, value, onChange, legend }) => (
  <fieldset>
    <legend className="label">{legend}</legend>
    <div className="space-y-2">
      {Object.entries(options).map(([key, label]) => (
        <label key={key} className={`flex items-center gap-3 min-h-11 px-3.5 rounded-lg border text-sm cursor-pointer ${value === key ? 'border-primary bg-primary-light font-semibold' : 'border-line'}`}>
          <input type="radio" name={name} checked={value === key} onChange={() => onChange(key)} className="accent-primary" />{label}
        </label>
      ))}
    </div>
  </fieldset>
);

const CartPage = () => {
  const { cart, removeFromCart, updateCartQty, refreshCart, refreshCounts, currentUser, showToast } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const buyId = params.get('buy');
  const { data: courier, reload: reloadCourier } = useFetch('/courier');

  const [toggled, setToggled] = useState({});
  const [form, setForm] = useState({ delivery: 'meetup', zone: '', payment: 'cash', address: '', phone: currentUser.phone ? `0${currentUser.phone.slice(2)}` : '', note: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target ? e.target.value : e }));

  // Harga dan stok bisa berubah sejak keranjang terakhir dimuat
  useEffect(() => { refreshCart().catch(console.error); }, [refreshCart]);

  const isAvailable = ({ product, qty }) => product.status === 'active' && product.stock >= qty;
  // Bawaan: semua barang terpilih. Dari "Beli sekarang": hanya barang itu.
  const isSelected = (item) => isAvailable(item) && (toggled[item.product_id] ?? (!buyId || buyId === item.product_id));
  const selected = cart.filter(isSelected);
  const goods = selected.reduce((sum, i) => sum + i.price * i.qty, 0);
  const sellers = [...new Map(selected.map(i => [i.product.seller_id, i.product.seller])).values()];
  const sellerCount = sellers.length;

  // Ongkir harus sama dengan perhitungan place_order di backend/db/007_kurir.sql
  const selfFee = sellers.reduce((sum, s) => sum + (s?.delivery_fee || 0), 0);
  const zone = courier?.zones.find(z => z.name === form.zone);
  const deliveryOptions = {
    meetup: `${DELIVERY.meetup}, tanpa ongkir`,
    ...(courier?.is_open && { courier: `${DELIVERY.courier}, mulai ${rupiah(Math.min(...courier.zones.map(z => z.fee)) * Math.max(1, sellerCount))}` }),
    ...(sellerCount > 0 && sellers.every(s => s?.self_delivery) && { delivery: `${DELIVERY.delivery}, ${selfFee > 0 ? rupiah(selfFee) : 'gratis ongkir'}` }),
  };
  const delivery = deliveryOptions[form.delivery] ? form.delivery : 'meetup';
  const byCourier = delivery === 'courier';
  const payment = byCourier ? 'transfer' : form.payment;
  const courierFee = byCourier && zone ? zone.fee * sellerCount : 0;
  const toSellers = goods + (delivery === 'delivery' ? selfFee : 0);
  const total = toSellers + courierFee;

  const groups = Object.values(cart.reduce((acc, item) => {
    const key = item.product.seller_id;
    (acc[key] ||= { seller: item.product.seller, items: [] }).items.push(item);
    return acc;
  }, {}));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { data } = await api.post('/orders', { ...form, delivery, payment, productIds: selected.map(i => i.product_id), expectedTotal: total });
      showToast(data.orderIds.length > 1 ? `${data.orderIds.length} pesanan dibuat, satu untuk tiap penjual` : 'Pesanan dibuat. Tunggu penjual menerimanya.');
      navigate('/orders');
      refreshCounts();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
    refreshCart().catch(console.error);
    reloadCourier();
  };

  if (cart.length === 0) {
    return <div className="page"><h1 className="page-title mb-5">Keranjang</h1>
      <Empty icon="fa-cart-shopping" title="Keranjangmu kosong" text="Barang yang kamu tambahkan akan muncul di sini." to="/products" action="Cari barang" /></div>;
  }

  return (
    <div className="page">
      <h1 className="page-title mb-5">Keranjang</h1>
      <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
        <div className="space-y-4">
          {groups.map(({ seller, items }) => (
            <section key={seller?.id || 'x'} className="card">
              <h2 className="text-sm font-semibold px-4 py-3 border-b border-line">
                <i className="fa-solid fa-store text-primary mr-2" aria-hidden="true"></i>
                <Link to={`/toko/${seller?.id}`} className="hover:underline">{seller?.name || 'Penjual'}</Link>
              </h2>
              <ul className="divide-y divide-line">
                {items.map(item => {
                  const p = item.product;
                  const ok = isAvailable(item);
                  const canAdjust = p.status === 'active' && p.stock > 0;
                  return (
                    <li key={item.product_id} className="p-4 flex gap-3">
                      <label className="flex items-center justify-center w-6 shrink-0">
                        <input type="checkbox" checked={isSelected(item)} disabled={!ok} aria-label={`Pilih ${p.name}`}
                          onChange={e => setToggled(t => ({ ...t, [item.product_id]: e.target.checked }))} className="w-5 h-5 accent-primary" />
                      </label>
                      <Link to={`/product/${p.id}`} className="shrink-0" aria-label={p.name}>
                        <ProductImage src={p.images?.[0]} className={`w-20 h-20 rounded-lg ${ok ? '' : 'opacity-50'}`} />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <Link to={`/product/${p.id}`} className="text-sm font-medium line-clamp-2 hover:underline">{p.name}</Link>
                        <p className="mt-0.5"><span className="price">{rupiah(item.price)}</span>{item.price < p.price && <span className="text-xs text-muted ml-2"><s>{rupiah(p.price)}</s> harga nego</span>}</p>
                        {!ok && <p className="text-sm text-red-700 font-medium mt-1">{canAdjust ? `Stok tersisa ${p.stock}` : 'Stok habis atau tidak dijual lagi'}</p>}
                        <div className="flex items-center justify-between mt-2">
                          {canAdjust ? <QtyInput value={item.qty} max={p.stock} onChange={qty => updateCartQty(item.product_id, Math.min(qty, p.stock))} /> : <span />}
                          <button onClick={() => removeFromCart(item.product_id)} className="btn-icon hover:text-red-700" aria-label={`Hapus ${p.name}`}>
                            <i className="fa-solid fa-trash-can" aria-hidden="true"></i>
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <form onSubmit={submit} className="card p-5 space-y-5 lg:sticky lg:top-32">
          <h2 className="section-title">Buat pesanan</h2>
          <Choice name="delivery" legend="Serah terima" options={deliveryOptions} value={delivery} onChange={set('delivery')} />
          {byCourier && (
            <div>
              <label htmlFor="zone" className="label">Zona pengantaran</label>
              <select id="zone" required value={zone ? form.zone : ''} onChange={set('zone')} className="input">
                <option value="">Pilih zona</option>
                {courier.zones.map(z => <option key={z.name} value={z.name}>{z.name}, {rupiah(z.fee)}</option>)}
              </select>
              {courier.note && <p className="hint">{courier.note}</p>}
            </div>
          )}
          <div>
            <label htmlFor="address" className="label">{delivery === 'meetup' ? 'Usulan titik & waktu ketemu' : 'Alamat pengantaran'}</label>
            <textarea id="address" required minLength={5} maxLength={500} rows={2} value={form.address} onChange={set('address')} className="input"
              placeholder={delivery === 'meetup' ? 'Misalnya: kantin FIK, Selasa jam 12' : 'Nama jalan, nomor kos, patokan'} />
          </div>
          <div>
            <label htmlFor="phone" className="label">Nomor WhatsApp</label>
            <input id="phone" type="tel" inputMode="tel" autoComplete="tel" required value={form.phone} onChange={set('phone')} className="input" placeholder="081234567890" />
            <p className="hint">Hanya terlihat oleh penjual dan kurir pesananmu.</p>
          </div>
          {byCourier
            ? <p className="text-sm bg-bg-custom rounded-lg p-3"><span className="font-semibold">Pembayaran:</span> harga barang ditransfer ke penjual, ongkir dibayar ke kurir saat barang sampai.</p>
            : <Choice name="payment" legend="Pembayaran" options={PAYMENT} value={payment} onChange={set('payment')} />}
          <div>
            <label htmlFor="note" className="label">Catatan <span className="font-normal text-muted">(opsional)</span></label>
            <input id="note" maxLength={300} value={form.note} onChange={set('note')} className="input" />
          </div>
          <div className="border-t border-line pt-4">
            {delivery !== 'meetup' && (
              <dl className="text-sm text-muted space-y-1 mb-2">
                <div className="flex justify-between"><dt>{byCourier ? 'Transfer ke penjual' : 'Harga barang'}</dt><dd>{rupiah(goods)}</dd></div>
                <div className="flex justify-between"><dt>{byCourier ? 'Bayar ke kurir' : 'Ongkir penjual'}</dt><dd>{byCourier ? (zone ? rupiah(courierFee) : 'Pilih zona') : rupiah(selfFee)}</dd></div>
              </dl>
            )}
            <div className="flex justify-between items-baseline">
              <span className="text-sm">Total {selected.reduce((n, i) => n + i.qty, 0)} barang</span>
              <span className="price text-xl">{rupiah(total)}</span>
            </div>
            {sellerCount > 1 && <p className="hint">Dibagi menjadi {sellerCount} pesanan, satu untuk tiap penjual{delivery !== 'meetup' && ', dengan ongkir masing-masing'}.</p>}
            {payment === 'transfer' && <p className="hint">Rekening penjual muncul setelah pesananmu diterima. Jangan transfer sebelum itu.</p>}
          </div>
          {error && <p role="alert" className="text-sm text-red-800 bg-red-50 rounded-lg p-3">{error}</p>}
          <button disabled={busy || selected.length === 0} className="btn-primary w-full">
            {busy ? 'Memproses...' : selected.length === 0 ? 'Pilih barang dulu' : 'Pesan sekarang'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CartPage;
