import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Link } from 'react-router-dom';

const SellerDashboard = () => {
  const { currentUser, products, addProduct, deleteProduct, orders, fetchSellerOrders, showToast } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', price: '', category: '', condition: 'Good', size: 'M', images: [''] });

  useEffect(() => {
    if (currentUser?.role === 'seller' || currentUser?.role === 'admin') fetchSellerOrders();
  }, [currentUser]);

  const myProducts = products.filter(p => p.seller_id === currentUser?.id);
  const myOrders = orders.filter(o => o.items?.some?.(i => {
    const p = products.find(pr => pr.id === i.product_id);
    return p?.seller_id === currentUser?.id;
  }));

  if (!currentUser || currentUser.role !== 'seller') {
    return (
      <div className="min-h-screen bg-bg-custom flex items-center justify-center px-6 pt-20 pb-16 font-sans">
        <div className="text-center max-w-md animate-fade-up">
          <div className="w-20 h-20 bg-white rounded-2xl border border-gray-100/80 flex items-center justify-center mx-auto mb-6 shadow-soft animate-float">
            <i className="fa-solid fa-store text-2xl text-gray-300"></i>
          </div>
          <h2 className="text-2xl font-extrabold text-ink mb-2">Akses Khusus Penjual</h2>
          <p className="text-gray-500 mb-8">Halaman ini hanya untuk akun penjual.</p>
          <Link to="/" className="btn-primary">
            <i className="fa-solid fa-arrow-left"></i>
            Kembali
          </Link>
        </div>
      </div>
    );
  }

  const handleAddProduct = async () => {
    if (!formData.name || !formData.price) { showToast('Lengkapi data!'); return; }
    await addProduct({ ...formData, price: parseInt(formData.price), seller_id: currentUser.id, seller_name: currentUser.name, status: 'active' });
    setShowForm(false);
    setFormData({ name: '', description: '', price: '', category: '', condition: 'Good', size: 'M', images: [''] });
  };

  const categories = ['Aksesori & Gadget', 'Buku & Alat Tulis', 'Elektronik', 'Fashion', 'Alat Kuliah', 'Perabot Kos'];

  const stats = [
    { label: 'Produk Saya', value: myProducts.length, icon: 'fa-box', class: 'stat-green' },
    { label: 'Pesanan Masuk', value: myOrders.length, icon: 'fa-clipboard-list', class: 'stat-yellow' },
    { label: 'Terjual', value: myOrders.filter(o => o.status === 'delivered').length, icon: 'fa-check', class: 'stat-blue' },
    { label: 'Total Pendapatan', value: `Rp ${myOrders.filter(o => o.status === 'delivered').reduce((s, o) => s + (o.total || 0), 0).toLocaleString('id-ID')}`, icon: 'fa-money-bill', class: 'stat-purple' },
  ];

  return (
    <div className="min-h-screen bg-bg-custom pt-20 md:pt-[140px] pb-24 font-sans">
      <div className="max-w-5xl mx-auto px-5 md:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink tracking-tight">Dashboard Penjual</h1>
          <p className="text-gray-400 text-sm mt-1 font-medium">Kelola produk dan pesananmu</p>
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

        <div className="bg-white rounded-2xl p-5 md:p-6 border border-gray-100/80 shadow-soft mb-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, #486C26, #FFD600, #486C26)' }}></div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-extrabold text-ink">Produk Saya</h2>
              <p className="text-xs text-gray-400 mt-0.5">{myProducts.length} barang</p>
            </div>
            <button onClick={() => setShowForm(!showForm)} className="text-white py-2.5 px-5 rounded-xl font-bold text-xs transition-all shadow-sm flex items-center gap-2 hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)' }}>
              <i className="fa-solid fa-plus"></i>
              {showForm ? 'Tutup' : 'Tambah'}
            </button>
          </div>

          {showForm && (
            <div className="mb-6 p-4 bg-gray-50/80 rounded-2xl space-y-3 animate-fade-up">
              <input type="text" placeholder="Nama barang" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="input-field-alt text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="input-field-alt text-sm">
                  <option value="">Kategori</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <input type="text" placeholder="Harga" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} className="input-field-alt text-sm" />
              </div>
              <textarea placeholder="Deskripsi" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={3} className="input-field-alt text-sm resize-none" />
              <button onClick={handleAddProduct} className="w-full text-white py-3 rounded-2xl font-bold text-sm transition-all hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #486C26, #2F4A1A)' }}>Simpan Produk</button>
            </div>
          )}

          {myProducts.length > 0 ? (
            <div className="space-y-3">
              {myProducts.map(p => (
                <div key={p.id} className="flex items-center gap-4 p-3 bg-gray-50/80 rounded-xl hover:bg-gray-50 transition-all group">
                  <div className="w-14 h-14 rounded-xl bg-gray-200/80 overflow-hidden flex-shrink-0">
                    <img src={p.images?.[0] || ''} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-ink truncate">{p.name}</p>
                    <p className="text-xs text-gray-400">Rp {p.price?.toLocaleString('id-ID')} &middot; {p.status}</p>
                  </div>
                  <button onClick={() => deleteProduct(p.id)} className="text-red-400 hover:text-red-600 text-sm px-3 py-1.5 rounded-lg hover:bg-red-50/80 transition-all opacity-0 group-hover:opacity-100">
                    <i className="fa-solid fa-trash-can"></i>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-8">Belum ada produk. Klik "Tambah" untuk mulai menjual.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 md:p-6 border border-gray-100/80 shadow-soft relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, #FFD600, #486C26, #FFD600)' }}></div>
          <div className="mb-5">
            <h2 className="text-lg font-extrabold text-ink">Pesanan Masuk</h2>
            <p className="text-xs text-gray-400 mt-0.5">{myOrders.length} pesanan</p>
          </div>
          {myOrders.length > 0 ? (
            <div className="space-y-3">
              {myOrders.map(o => (
                <div key={o.id} className="flex items-center justify-between p-3 bg-gray-50/80 rounded-xl hover:bg-gray-50 transition-all">
                  <div>
                    <p className="text-sm font-bold text-ink">#{o.id?.slice(0, 8)}</p>
                    <p className="text-xs text-gray-400">Rp {o.total?.toLocaleString('id-ID')}</p>
                  </div>
                  <span className="badge-yellow text-[10px]">{o.status}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-8">Belum ada pesanan masuk.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SellerDashboard;
