import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Link } from 'react-router-dom';

const AdminDashboard = () => {
  const { currentUser, products, orders, fetchOrders, users, fetchUsers, updateOrderStatus, deleteProduct, showToast } = useApp();

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      fetchOrders();
      fetchUsers();
    }
  }, [currentUser]);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="min-h-screen bg-bg-custom flex items-center justify-center px-6 pt-20 pb-16 font-sans">
        <div className="text-center max-w-md animate-fade-up">
          <div className="w-20 h-20 bg-white rounded-2xl border border-gray-100/80 flex items-center justify-center mx-auto mb-6 shadow-soft animate-float">
            <i className="fa-solid fa-shield-halved text-2xl text-gray-300"></i>
          </div>
          <h2 className="text-2xl font-extrabold text-ink mb-2">Akses Admin</h2>
          <p className="text-gray-500 mb-8">Halaman ini hanya untuk administrator.</p>
          <Link to="/" className="btn-primary">
            <i className="fa-solid fa-arrow-left"></i>
            Kembali
          </Link>
        </div>
      </div>
    );
  }

  const activeProducts = products.filter(p => p.status === 'active').length;
  const totalRevenue = orders.filter(o => o.status === 'delivered').reduce((s, o) => s + (o.total || 0), 0);

  const stats = [
    { label: 'Total Produk', value: products.length, icon: 'fa-box', class: 'stat-green' },
    { label: 'Produk Aktif', value: activeProducts, icon: 'fa-check-circle', class: 'stat-blue' },
    { label: 'Total Pesanan', value: orders.length, icon: 'fa-clipboard-list', class: 'stat-yellow' },
    { label: 'Pendapatan', value: `Rp ${totalRevenue.toLocaleString('id-ID')}`, icon: 'fa-money-bill', class: 'stat-purple' },
  ];

  const statusColors = {
    pending: 'badge-yellow',
    processed: 'badge-blue',
    shipped: 'badge-purple',
    delivered: 'badge-green',
    cancelled: 'badge-red',
  };

  return (
    <div className="min-h-screen bg-bg-custom pt-20 md:pt-[140px] pb-24 font-sans">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink tracking-tight">Dashboard Admin</h1>
          <p className="text-gray-400 text-sm mt-1 font-medium">Kelola seluruh platform Veteran Store</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-8">
          {stats.map((stat, i) => (
            <div key={i} className={`${stat.class} rounded-2xl p-4 md:p-5 border animate-fade-up hover:-translate-y-1 transition-all duration-300`}
              style={{ animationDelay: `${i * 0.08}s`, animationFillMode: 'both' }}>
              <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center mb-3 shadow-sm">
                <i className={`fa-solid ${stat.icon} text-primary text-sm`}></i>
              </div>
              <p className="text-xl md:text-2xl font-extrabold text-ink">{stat.value}</p>
              <p className="text-xs text-gray-500 mt-0.5 font-medium">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl p-5 md:p-6 border border-gray-100/80 shadow-soft mb-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, #486C26, #C9A44C, #486C26)' }}></div>
          <h2 className="text-lg font-extrabold text-ink mb-4">Pengguna ({users.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 text-xs uppercase tracking-wider">
                  <th className="pb-3 pr-4 font-bold">Nama</th>
                  <th className="pb-3 pr-4 font-bold">Email</th>
                  <th className="pb-3 pr-4 font-bold">Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-t border-gray-50/80 hover:bg-gray-50/50 transition-all">
                    <td className="py-3 pr-4 font-bold text-ink">{user.name}</td>
                    <td className="py-3 pr-4 text-gray-500">{user.email}</td>
                    <td className="py-3">
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                        user.role === 'admin' ? 'badge-red' :
                        user.role === 'seller' ? 'badge-purple' :
                        'badge-gray'
                      }`}>
                        {user.role || 'customer'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 md:p-6 border border-gray-100/80 shadow-soft mb-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, #C9A44C, #486C26, #C9A44C)' }}></div>
          <h2 className="text-lg font-extrabold text-ink mb-4">Semua Pesanan ({orders.length})</h2>
          {orders.length > 0 ? (
            <div className="space-y-3">
              {orders.map(order => (
                <div key={order.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-gray-50/80 rounded-xl gap-3 hover:bg-gray-50 transition-all">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-ink">#{order.id?.slice(0, 8)}</p>
                      <span className={`${statusColors[order.status] || 'badge-gray'} flex items-center gap-1`}>
                        {order.status || 'pending'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(order.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' })} &middot; Rp {order.total?.toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {['pending', 'processed'].includes(order.status) && (
                      <>
                        <button onClick={() => updateOrderStatus(order.id, 'processed')} className="px-4 py-2 text-white rounded-xl text-xs font-bold transition-all hover:opacity-90"
                          style={{ background: 'linear-gradient(135deg, #3B82F6, #2563EB)' }}>
                          Proses
                        </button>
                        <button onClick={() => updateOrderStatus(order.id, 'shipped')} className="px-4 py-2 text-white rounded-xl text-xs font-bold transition-all hover:opacity-90"
                          style={{ background: 'linear-gradient(135deg, #A855F7, #7C3AED)' }}>
                          Kirim
                        </button>
                      </>
                    )}
                    {order.status === 'shipped' && (
                      <button onClick={() => updateOrderStatus(order.id, 'delivered')} className="px-4 py-2 text-white rounded-xl text-xs font-bold transition-all hover:opacity-90"
                        style={{ background: 'linear-gradient(135deg, #22C55E, #16A34A)' }}>
                        Selesai
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-10">Belum ada pesanan.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 md:p-6 border border-gray-100/80 shadow-soft relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, #486C26, #A855F7, #486C26)' }}></div>
          <h2 className="text-lg font-extrabold text-ink mb-4">Semua Produk ({products.length})</h2>
          {products.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-400 text-xs uppercase tracking-wider">
                    <th className="pb-3 pr-4 font-bold">Produk</th>
                    <th className="pb-3 pr-4 font-bold">Harga</th>
                    <th className="pb-3 pr-4 font-bold">Status</th>
                    <th className="pb-3 font-bold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id} className="border-t border-gray-50/80 hover:bg-gray-50/50 transition-all">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-gray-100/80 overflow-hidden flex-shrink-0">
                            {p.images?.[0] && <img src={p.images[0]} alt="" className="w-full h-full object-cover" />}
                          </div>
                          <span className="font-bold text-ink truncate max-w-[200px]">{p.name}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-bold gradient-text price-num">Rp {p.price?.toLocaleString('id-ID')}</td>
                      <td className="py-3 pr-4">
                        <span className={`${p.status === 'active' ? 'badge-green' : 'badge-gray'} text-[10px]`}>
                          {p.status || 'inactive'}
                        </span>
                      </td>
                      <td className="py-3">
                        <button onClick={() => deleteProduct(p.id)} className="text-red-400 hover:text-red-600 transition-colors text-sm hover:bg-red-50 rounded-lg p-1.5">
                          <i className="fa-solid fa-trash-can"></i>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-10">Belum ada produk.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
