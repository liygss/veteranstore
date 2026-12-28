import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import api from '../api/axios';
import OrderCard from './OrderCard';
import OrderTabs from './OrderTabs';
import { ORDER_TABS } from './orderConfig';

const PRODUCT_STATUS = {
  active:   { label: 'Tampil',        badge: 'badge-green' },
  reserved: { label: 'Dipesan',       badge: 'badge-yellow' }, // data lama sebelum ada stok
  sold:     { label: 'Habis',         badge: 'badge-red' },
  inactive: { label: 'Disembunyikan', badge: 'badge-gray' },
};

// Ubah stok langsung dari daftar; disimpan saat Enter / keluar dari kolom
const StockEditor = ({ product, onSave }) => {
  const [value, setValue] = useState(String(product.stock ?? 0));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const stock = parseInt(value, 10);
    if (!Number.isInteger(stock) || stock < 0 || stock === product.stock) {
      setValue(String(product.stock ?? 0));
      return;
    }
    setSaving(true);
    const ok = await onSave(product, stock);
    setSaving(false);
    if (!ok) setValue(String(product.stock ?? 0));
  };

  return (
    <label className="flex items-center gap-1.5 text-xs text-gray-400" title="Ubah stok">
      Stok
      <input type="number" min="0" max="999" value={value} disabled={saving}
        onChange={e => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
        className="w-16 bg-white border border-gray-200/80 rounded-lg px-2 py-1 text-sm font-bold text-ink outline-none focus:border-primary disabled:opacity-50" />
    </label>
  );
};

// Toko Saya: setiap mahasiswa bisa berjualan dari akun yang sama dengan akun belanjanya
const SellerDashboard = () => {
  const { currentUser, updateProduct, deleteProduct } = useApp();
  const [myProducts, setMyProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('active');

  const [reloadKey, setReloadKey] = useState(0);
  const load = () => setReloadKey(k => k + 1);
  const userId = currentUser?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    Promise.all([api.get('/products/mine'), api.get('/orders/seller')])
      .then(([p, o]) => {
        if (cancelled) return;
        setMyProducts(p.data);
        setOrders(o.data);
      })
      .catch(console.error)
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [userId, reloadKey]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-bg-custom flex items-center justify-center px-6 pt-20 pb-16 font-sans">
        <div className="text-center max-w-md animate-fade-up">
          <div className="w-20 h-20 bg-white rounded-2xl border border-gray-100/80 flex items-center justify-center mx-auto mb-6 shadow-soft animate-float">
            <i className="fa-solid fa-store text-2xl text-gray-300"></i>
          </div>
          <h2 className="text-2xl font-extrabold text-ink mb-2">Login Diperlukan</h2>
          <p className="text-gray-500 mb-8">Masuk untuk mengelola tokomu.</p>
          <Link to="/login" className="btn-primary">
            <i className="fa-solid fa-arrow-right-to-bracket"></i>
            Masuk
          </Link>
        </div>
      </div>
    );
  }

  const saveStock = async (p, stock) => {
    const res = await updateProduct(p.id, { stock });
    if (res.success) load();
    return res.success;
  };

  const toggleVisible = async (p) => {
    const res = await updateProduct(p.id, { status: p.status === 'inactive' ? 'active' : 'inactive' });
    if (res.success) load();
  };

  const remove = async (p) => {
    if (await deleteProduct(p.id)) load();
  };

  const needAction = orders.filter(o => o.status === 'pending' || o.status === 'processed').length;
  const income = orders.filter(o => o.status === 'delivered').reduce((s, o) => s + (o.total || 0), 0);
  const visibleOrders = orders.filter(o => ORDER_TABS.find(t => t.key === tab).match(o.status));

  const stats = [
    { label: 'Barang Tampil', value: myProducts.filter(p => p.status === 'active').length, icon: 'fa-box', class: 'stat-green' },
    { label: 'Perlu Diproses', value: needAction, icon: 'fa-bell', class: 'stat-yellow' },
    { label: 'Unit Terjual', value: orders.filter(o => o.status === 'delivered').reduce((n, o) => n + o.items.reduce((m, i) => m + (i.qty || 1), 0), 0), icon: 'fa-check', class: 'stat-blue' },
    { label: 'Pendapatan', value: `Rp ${income.toLocaleString('id-ID')}`, icon: 'fa-money-bill', class: 'stat-purple' },
  ];

  return (
    <div className="min-h-screen bg-bg-custom pt-20 md:pt-[140px] pb-24 font-sans">
      <div className="max-w-5xl mx-auto px-5 md:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-ink tracking-tight">Toko Saya</h1>
            <p className="text-gray-400 text-sm mt-1 font-medium">Kelola barang jualan dan pesanan masuk</p>
          </div>
          <Link to="/jual" className="text-white py-2.5 px-5 rounded-xl font-bold text-xs transition-all shadow-sm flex items-center gap-2 hover:opacity-90 whitespace-nowrap"
            style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)' }}>
            <i className="fa-solid fa-plus"></i> Jual Barang
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-8">
          {stats.map((stat, i) => (
            <div key={i} className={`${stat.class} rounded-2xl p-4 md:p-5 border animate-fade-up hover:-translate-y-1 transition-all duration-300`}
              style={{ animationDelay: `${i * 0.08}s`, animationFillMode: 'both' }}>
              <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center mb-3 shadow-sm">
                <i className={`fa-solid ${stat.icon} text-primary text-sm`}></i>
              </div>
              <p className="text-lg md:text-xl font-extrabold text-ink">{stat.value}</p>
              <p className="text-xs text-gray-500 mt-0.5 font-medium">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* PESANAN MASUK — paling atas karena butuh tindakan */}
        <div className="mb-10">
          <div className="mb-4">
            <h2 className="text-lg font-extrabold text-ink">Pesanan Masuk</h2>
            <p className="text-xs text-gray-400 mt-0.5">Pesanan dari pembeli untuk barang jualanmu</p>
          </div>
          <OrderTabs orders={orders} tab={tab} setTab={setTab} />
          {loading ? (
            <p className="text-sm text-gray-400 text-center py-10">Memuat...</p>
          ) : visibleOrders.length > 0 ? (
            <div className="space-y-3">
              {visibleOrders.map(o => <OrderCard key={o.id} order={o} view="seller" onChanged={load} />)}
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-10 bg-white rounded-2xl border border-gray-100/80">Belum ada pesanan di sini.</p>
          )}
        </div>

        {/* BARANG SAYA */}
        <div className="bg-white rounded-2xl p-5 md:p-6 border border-gray-100/80 shadow-soft relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, #486C26, #C9A44C, #486C26)' }}></div>
          <div className="mb-5">
            <h2 className="text-lg font-extrabold text-ink">Barang Saya</h2>
            <p className="text-xs text-gray-400 mt-0.5">{myProducts.length} barang</p>
          </div>

          {myProducts.length > 0 ? (
            <div className="space-y-3">
              {myProducts.map(p => {
                const st = PRODUCT_STATUS[p.status] || PRODUCT_STATUS.inactive;
                return (
                  <div key={p.id} className="flex flex-wrap sm:flex-nowrap items-center gap-4 p-3 bg-gray-50/80 rounded-xl hover:bg-gray-50 transition-all">
                    <Link to={`/product/${p.id}`} className="w-14 h-14 rounded-xl bg-gray-200/80 overflow-hidden flex-shrink-0">
                      {p.images?.[0] && <img src={p.images[0]} alt="" className="w-full h-full object-cover" />}
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link to={`/product/${p.id}`} className="font-bold text-sm text-ink truncate block hover:text-primary">{p.name}</Link>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-gray-400 price-num">Rp {p.price?.toLocaleString('id-ID')}</span>
                        <span className={`${st.badge} text-[10px]`}>{st.label}</span>
                      </div>
                    </div>
                    <StockEditor key={`${p.id}-${p.stock}`} product={p} onSave={saveStock} />
                    <div className="flex items-center gap-1">
                      <button onClick={() => toggleVisible(p)} title={p.status === 'inactive' ? 'Tampilkan di katalog' : 'Sembunyikan dari katalog'}
                        className="text-gray-400 hover:text-ink text-sm px-3 py-1.5 rounded-lg hover:bg-white transition-all">
                        <i className={`fa-solid ${p.status === 'inactive' ? 'fa-eye' : 'fa-eye-slash'}`}></i>
                      </button>
                      <button onClick={() => remove(p)} title="Hapus"
                        className="text-red-400 hover:text-red-600 text-sm px-3 py-1.5 rounded-lg hover:bg-red-50/80 transition-all">
                        <i className="fa-solid fa-trash-can"></i>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-gray-400 mb-4">Belum ada barang yang kamu jual.</p>
              <Link to="/jual" className="btn-primary"><i className="fa-solid fa-plus"></i> Jual Barang Pertamamu</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SellerDashboard;
