import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import api from '../api/axios';
import Reveal from './ui/Reveal';
import OrderCard from './OrderCard';
import OrderTabs from './OrderTabs';
import { ORDER_TABS } from './orderConfig';

const Orders = () => {
  const { currentUser } = useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('active');

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey(k => k + 1);
  const userId = currentUser?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    api.get('/orders/my')
      .then(res => { if (!cancelled) setOrders(res.data); })
      .catch(console.error)
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [userId, reloadKey]);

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

  const visible = orders.filter(o => ORDER_TABS.find(t => t.key === tab).match(o.status));

  return (
    <div className="min-h-screen bg-bg-custom pt-20 md:pt-[140px] pb-24 font-sans">
      <div className="max-w-4xl mx-auto px-5 md:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-ink tracking-tight">Pesanan Saya</h1>
            <p className="text-gray-400 text-sm mt-1 font-medium">Barang yang kamu beli</p>
          </div>
          <Link to="/seller" className="text-sm font-bold text-primary hover:underline flex items-center gap-1.5 whitespace-nowrap">
            <i className="fa-solid fa-store"></i> Pesanan masuk di Toko Saya
          </Link>
        </div>

        <OrderTabs orders={orders} tab={tab} setTab={setTab} />

        {loading ? (
          <p className="text-sm text-gray-400 text-center py-16">Memuat pesanan...</p>
        ) : visible.length > 0 ? (
          <div className="space-y-3">
            {visible.map(order => (
              <Reveal key={order.id}>
                <OrderCard order={order} view="buyer" onChanged={reload} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-white rounded-3xl border border-gray-100/80 shadow-soft">
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 animate-float" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.06), rgba(201,164,76,0.06))' }}>
              <i className="fa-solid fa-receipt text-3xl text-gray-300"></i>
            </div>
            <p className="text-lg font-extrabold text-ink mb-1">Belum ada pesanan di sini</p>
            <p className="text-sm text-gray-400 mb-8">Ayo cari barang incaranmu!</p>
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
