import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Link, useNavigate } from 'react-router-dom';

const CartPage = () => {
  const { cart, removeFromCart, updateCartQty, clearCart, placeOrder, currentUser, showToast } = useApp();
  const navigate = useNavigate();
  const [address, setAddress] = useState('');
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  // Data produk ikut dikirim dari GET /cart, jadi barang yang sudah dipesan orang lain tetap terlihat
  const cartItems = cart.filter(item => item.product);
  const isAvailable = (item) => item.product.status === 'active' && item.product.stock >= item.qty;
  const availableItems = cartItems.filter(isAvailable);
  const unavailableCount = cartItems.length - availableItems.length;

  // Satu checkout = satu pesanan per penjual
  const sellerGroups = [];
  for (const item of cartItems) {
    const sellerId = item.product.seller_id;
    let group = sellerGroups.find(g => g.sellerId === sellerId);
    if (!group) {
      group = { sellerId, sellerName: item.product.seller_name || 'Mahasiswa UPN', items: [] };
      sellerGroups.push(group);
    }
    group.items.push(item);
  }
  const sellerCount = new Set(availableItems.map(i => i.product.seller_id)).size;

  const total = availableItems.reduce((sum, i) => sum + (i.product.price || 0) * i.qty, 0);
  const totalQty = cartItems.reduce((sum, i) => sum + i.qty, 0);

  // Barang habis dihapus; barang yang stoknya berkurang jumlahnya disesuaikan
  const fixUnavailable = async () => {
    for (const item of cartItems.filter(i => !isAvailable(i))) {
      const { status, stock } = item.product;
      if (status === 'active' && stock > 0) await updateCartQty(item.product_id, stock);
      else await removeFromCart(item.product_id);
    }
  };

  const handleCheckout = async () => {
    if (unavailableCount > 0) {
      showToast('Sesuaikan dulu barang yang stoknya habis atau kurang.');
      return;
    }
    if (!address.trim()) {
      showToast('Isi alamat / titik COD dan kontak yang bisa dihubungi.');
      return;
    }
    setCheckoutLoading(true);
    const result = await placeOrder(address);
    if (result.success) {
      setShowCheckout(false);
      setAddress('');
      navigate('/orders');
    }
    setCheckoutLoading(false);
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-bg-custom flex items-center justify-center px-6 pt-20 pb-16">
        <div className="text-center max-w-md animate-fade-up">
          <div className="w-20 h-20 bg-white rounded-2xl border border-gray-100/80 flex items-center justify-center mx-auto mb-6 shadow-soft animate-float">
            <i className="fa-solid fa-lock text-2xl text-gray-300"></i>
          </div>
          <h2 className="text-2xl font-extrabold text-ink mb-2">Akses Terbatas</h2>
          <p className="text-gray-500 mb-8">Silakan masuk untuk melihat dan mengelola keranjang belanja.</p>
          <Link to="/login" className="btn-primary">
            <i className="fa-solid fa-arrow-right-to-bracket"></i>
            Masuk ke Akun
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-custom pt-20 md:pt-[140px] pb-24 font-sans">
      <div className="max-w-5xl mx-auto px-5 md:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-ink tracking-tight">Keranjang</h1>
            <p className="text-gray-500 text-sm mt-1 font-medium">{totalQty} barang</p>
          </div>
          {cartItems.length > 0 && (
            <button
              onClick={() => { if (window.confirm('Kosongkan keranjang?')) clearCart(); }}
              className="text-sm font-bold text-red-500 hover:text-red-600 transition-colors flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-red-50/80"
            >
              <i className="fa-solid fa-trash-can"></i>
              Kosongkan
            </button>
          )}
        </div>

        {cartItems.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-3xl border border-gray-100/80 shadow-soft animate-fade-up">
            <div className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 animate-float" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.06), rgba(201,164,76,0.06))' }}>
              <i className="fa-solid fa-bag-shopping text-3xl text-gray-300"></i>
            </div>
            <h3 className="text-xl font-extrabold text-ink mb-2">Keranjang Kosong</h3>
            <p className="text-gray-500 mb-8 max-w-sm mx-auto">Yuk tambah barang incaranmu dari koleksi kami!</p>
            <Link to="/products" className="btn-primary">
              <i className="fa-solid fa-store"></i>
              Mulai Belanja
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {unavailableCount > 0 && (
                <div className="flex items-center justify-between gap-3 bg-red-50/80 border border-red-100 rounded-2xl px-4 py-3 text-sm">
                  <span className="text-red-600 font-semibold">
                    <i className="fa-solid fa-triangle-exclamation mr-2"></i>
                    {unavailableCount} barang stoknya habis atau kurang dari jumlah di keranjang.
                  </span>
                  <button onClick={fixUnavailable} className="text-red-600 font-bold hover:underline whitespace-nowrap">Sesuaikan</button>
                </div>
              )}

              {sellerGroups.map(group => (
                <div key={group.sellerId || 'unknown'} className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-[0.1em] text-gray-400 flex items-center gap-2">
                    <i className="fa-solid fa-store text-primary/60"></i> {group.sellerName}
                  </p>
                  {group.items.map((item) => {
                    const p = item.product;
                    const available = isAvailable(item);
                    return (
                      <div key={item.product_id} className={`bg-white rounded-2xl p-4 md:p-5 border border-gray-100/80 shadow-soft flex gap-4 animate-slide-up relative overflow-hidden ${available ? '' : 'opacity-60'}`}>
                        <div className="absolute top-0 left-0 bottom-0 w-[3px] rounded-full" style={{ background: 'linear-gradient(180deg, #486C26, #C9A44C)' }}></div>
                        <div className="w-24 h-24 md:w-28 md:h-28 rounded-xl bg-gray-50 overflow-hidden flex-shrink-0 ml-1">
                          <img
                            src={p.images?.[0] || 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=200&auto=format&fit=crop'}
                            alt={p.name}
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link to={`/product/${p.id}`} className="font-bold text-ink hover:text-primary transition-colors line-clamp-1">
                                {p.name}
                              </Link>
                              <p className="text-xs text-gray-400 mt-0.5 font-medium">{p.category} &middot; {p.condition || 'Baik'}</p>
                            </div>
                            <p className="font-extrabold text-ink whitespace-nowrap gradient-text price-num">
                              Rp {((p.price || 0) * item.qty).toLocaleString('id-ID')}
                            </p>
                          </div>

                          <div className="flex items-center justify-between mt-auto pt-3">
                            {p.status === 'active' && p.stock > 0 ? (
                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1.5 rounded-xl p-1" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.06), rgba(201,164,76,0.06))' }}>
                                  <button
                                    onClick={() => updateCartQty(item.product_id, item.qty - 1)}
                                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white hover:shadow-sm transition-all text-gray-500"
                                  >
                                    <i className="fa-solid fa-minus text-xs"></i>
                                  </button>
                                  <span className="w-8 text-center font-bold text-sm text-ink">{item.qty}</span>
                                  <button
                                    onClick={() => updateCartQty(item.product_id, item.qty + 1)}
                                    disabled={item.qty >= p.stock}
                                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white hover:shadow-sm transition-all text-gray-500 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:shadow-none"
                                  >
                                    <i className="fa-solid fa-plus text-xs"></i>
                                  </button>
                                </div>
                                <span className={`text-[11px] font-medium ${available ? 'text-gray-400' : 'text-red-500'}`}>
                                  {available ? `Stok ${p.stock}` : `Stok tersisa ${p.stock}`}
                                </span>
                              </div>
                            ) : (
                              <span className="badge-red text-[10px]">{p.status === 'inactive' ? 'Tidak tersedia' : 'Stok habis'}</span>
                            )}
                            <button
                              onClick={() => removeFromCart(item.product_id)}
                              className="text-gray-300 hover:text-red-500 transition-colors w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50/80"
                            >
                              <i className="fa-solid fa-trash-can text-sm"></i>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl p-6 border border-gray-100/80 shadow-soft sticky top-28 animate-fade-up relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: 'linear-gradient(90deg, #486C26, #C9A44C, #486C26)' }}></div>
                <h3 className="font-extrabold text-lg text-ink mb-5 tracking-tight">Ringkasan</h3>

                <div className="space-y-3 text-sm mb-5 pb-5 border-b border-gray-100/80">
                  <div className="flex justify-between text-gray-500">
                    <span>Subtotal</span>
                    <span className="font-bold text-ink price-num">Rp {total.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-gray-500">
                    <span>Jumlah Barang</span>
                    <span className="font-bold text-ink">{availableItems.reduce((n, i) => n + i.qty, 0)} item</span>
                  </div>
                  {sellerCount > 1 && (
                    <p className="text-xs text-gray-400 pt-1">
                      <i className="fa-solid fa-circle-info mr-1.5 text-gold-dark/70"></i>
                      Pesanan akan dibagi ke {sellerCount} penjual. Tiap penjual memproses pesanannya sendiri.
                    </p>
                  )}
                </div>

                <div className="flex justify-between items-center mb-6">
                  <span className="font-bold text-ink">Total</span>
                  <span className="text-xl font-extrabold gradient-text price-num">Rp {total.toLocaleString('id-ID')}</span>
                </div>

                {!showCheckout ? (
                  <button
                    onClick={() => setShowCheckout(true)}
                    disabled={availableItems.length === 0 || unavailableCount > 0}
                    className="w-full text-white py-3.5 rounded-2xl font-bold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)', boxShadow: '0 8px 25px -5px rgba(22,33,15,0.5)' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'linear-gradient(135deg, #486C26, #2F4A1A)'; e.currentTarget.style.boxShadow = '0 12px 35px -5px rgba(72,108,38,0.5), 0 0 20px rgba(201,164,76,0.15)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg, #16210F, #2D4A1A)'; e.currentTarget.style.boxShadow = '0 8px 25px -5px rgba(22,33,15,0.5)'; }}>
                    <i className="fa-solid fa-truck mr-2"></i>
                    Checkout
                  </button>
                ) : (
                  <div className="space-y-3 animate-fade-up">
                    <textarea
                      placeholder={'Alamat kos / titik COD di kampus\nNo. WA yang bisa dihubungi penjual'}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      rows={3}
                      className="w-full bg-gray-50/80 border border-gray-200/60 rounded-2xl p-3 text-sm text-ink placeholder-gray-400/80 font-medium outline-none focus:bg-white focus:border-primary resize-none transition-all"
                      style={{ boxShadow: 'none' }}
                      onFocus={e => e.currentTarget.style.boxShadow = '0 0 0 4px rgba(72, 108, 38, 0.08)'}
                      onBlur={e => e.currentTarget.style.boxShadow = 'none'}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowCheckout(false)}
                        className="flex-1 bg-gray-100/80 text-gray-500 py-3 rounded-2xl font-bold hover:bg-gray-200 transition-all text-sm"
                      >
                        Batal
                      </button>
                      <button
                        onClick={handleCheckout}
                        disabled={checkoutLoading}
                        className="flex-[2] text-white py-3 rounded-2xl font-bold transition-all text-sm disabled:opacity-50"
                        style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)' }}
                        onMouseEnter={e => { if (!checkoutLoading) e.currentTarget.style.background = 'linear-gradient(135deg, #486C26, #2F4A1A)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg, #16210F, #2D4A1A)'; }}>
                        {checkoutLoading ? 'Memproses...' : 'Konfirmasi Pesanan'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;
