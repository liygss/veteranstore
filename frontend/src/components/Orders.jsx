import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import api from '../api/axios';
import Reveal from './ui/Reveal';

const Orders = () => {
  const { currentUser, orders, fetchMyOrders, showToast } = useApp();

  useEffect(() => {
    fetchMyOrders();
  }, [fetchMyOrders]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-bg-custom flex items-center justify-center px-6 pt-20 pb-16 font-sans">
        <div className="text-center max-w-md animate-fade-up">
          <div className="w-20 h-20 bg-white rounded-2xl border border-gray-100/80 flex items-center justify-center mx-auto mb-6 shadow-soft animate-float">
            <i className="fa-solid fa-clipboard-list text-2xl text-gray-300"></i>
          </div>
          <h2 className="text-2xl font-extrabold text-ink mb-2">Login Diperlukan</h2>
          <p className="text-gray-500 mb-8">Masuk untuk melihat pesanan.</p>
          <Link to="/login" className="btn-primary">
            <i className="fa-solid fa-arrow-right-to-bracket"></i>
            Masuk
          </Link>
        </div>
      </div>
    );
  }

  const handleCancel = async (orderId) => {
    try {
      await api.put(`/orders/${orderId}/cancel`);
      showToast('Pesanan dibatalkan');
      fetchMyOrders();
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal membatalkan pesanan');
    }
  };

  const statusConfig = {
    pending: { color: 'badge-yellow', icon: 'fa-clock', label: 'Menunggu' },
    processed: { color: 'badge-blue', icon: 'fa-cog', label: 'Diproses' },
    shipped: { color: 'badge-purple', icon: 'fa-truck', label: 'Dikirim' },
    delivered: { color: 'badge-green', icon: 'fa-check-circle', label: 'Selesai' },
    cancelled: { color: 'badge-red', icon: 'fa-xmark-circle', label: 'Dibatalkan' },
  };

  return (
    <div className="min-h-screen bg-bg-custom pt-20 md:pt-[140px] pb-24 font-sans">
      <div className="max-w-4xl mx-auto px-5 md:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink tracking-tight">Pesanan</h1>
          <p className="text-gray-400 text-sm mt-1 font-medium flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'linear-gradient(135deg, #486C26, #C9A44C)' }}></span>
            {orders.length} pesanan
          </p>
        </div>

        {orders.length > 0 ? (
          <div className="space-y-3">
            {orders.map(order => {
              const cfg = statusConfig[order.status] || statusConfig.pending;
              return (
                <Reveal key={order.id}>
                  <div className="bg-white rounded-2xl p-5 border border-gray-100/80 shadow-soft relative overflow-hidden">
                  <div className="absolute top-0 left-0 bottom-0 w-[3px]" style={{
                    background: order.status === 'delivered' ? 'linear-gradient(180deg, #22C55E, #16A34A)' :
                      order.status === 'shipped' ? 'linear-gradient(180deg, #A855F7, #7C3AED)' :
                      order.status === 'processed' ? 'linear-gradient(180deg, #3B82F6, #2563EB)' :
                      order.status === 'cancelled' ? 'linear-gradient(180deg, #EF4444, #DC2626)' :
                      'linear-gradient(180deg, #C9A44C, #B08D3E)'
                  }}></div>
                  <div className="flex items-center justify-between mb-3 ml-2">
                    <span className="text-xs text-gray-400 font-medium">#{order.id?.slice(0, 8)}</span>
                    <span className={`${cfg.color} flex items-center gap-1`}>
                      <i className={`fa-solid ${cfg.icon} text-[8px]`}></i>
                      {cfg.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 mb-4 ml-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-ink">
                        {order.items?.map?.(i => i.name || 'Barang').join(', ') || 'Barang'}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {order.items?.length || 0} item
                      </p>
                    </div>
                    <p className="font-extrabold gradient-text price-num">
                      Rp {order.total?.toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs ml-2">
                    <span className="text-gray-400">{new Date(order.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                    {order.status === 'pending' && (
                      <button onClick={() => handleCancel(order.id)} className="text-red-500 font-bold hover:underline transition-all">
                        Batalkan
                      </button>
                    )}
                  </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-24 bg-white rounded-3xl border border-gray-100/80 shadow-soft">
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 animate-float" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.06), rgba(201,164,76,0.06))' }}>
              <i className="fa-solid fa-receipt text-3xl text-gray-300"></i>
            </div>
            <p className="text-lg font-extrabold text-ink mb-1">Belum ada pesanan</p>
            <p className="text-sm text-gray-400 mb-8">Ayo belanja dulu!</p>
            <Link to="/products" className="btn-primary">
              <i className="fa-solid fa-store"></i>
              Mulai Belanja
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
