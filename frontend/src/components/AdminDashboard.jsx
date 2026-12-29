import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useApp } from '../context/useApp';
import useFetch from '../hooks/useFetch';
import { formatDate, rupiah } from '../utils';
import OrderList from './OrderList';
import ProductImage from './ui/ProductImage';
import { LoadError, Loading } from './ui/States';

const Section = ({ path, children }) => {
  const { data, loading, error, reload } = useFetch(path);
  if (loading) return <Loading />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  return children(data, reload);
};

const Blank = ({ children }) => <p className="card p-8 text-sm text-muted text-center">{children}</p>;

const Reports = () => {
  const { attempt } = useApp();
  return (
    <Section path="/admin/reports">{(reports, reload) => (reports.length === 0 ? <Blank>Tidak ada laporan yang perlu ditangani.</Blank> : (
      <ul className="space-y-3">
        {reports.map(r => {
          const act = async (action, message) => { if (await attempt(action, message)) reload(); };
          const resolve = () => api.put(`/admin/reports/${r.id}/resolve`);
          return (
            <li key={r.id} className="card p-4 flex flex-wrap items-center gap-4">
              <ProductImage src={r.product.images?.[0]} className="w-16 h-16 rounded-lg" />
              <div className="flex-1 min-w-52 text-sm">
                <Link to={`/product/${r.product.id}`} className="font-semibold hover:underline">{r.product.name}</Link>
                <p className="text-muted">Penjual {r.product.seller?.name || '-'}, dilaporkan {r.reporter?.name || 'pengguna'} ({formatDate(r.created_at)})</p>
                <p className="mt-1 wrap-anywhere">{r.reason}</p>
              </div>
              <button className="btn-outline" onClick={() => act(resolve, 'Laporan ditutup')}>Tidak masalah</button>
              <button className="btn-danger" onClick={() => act(async () => { await api.put(`/products/${r.product.id}`, { status: 'inactive' }); await resolve(); }, 'Barang disembunyikan')}>Sembunyikan barang</button>
            </li>
          );
        })}
      </ul>
    ))}</Section>
  );
};

const Users = () => {
  const { attempt } = useApp();
  return (
    <Section path="/admin/users">{(users, reload) => (
      <div className="card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-muted border-b border-line"><tr><th className="p-3">Nama</th><th className="p-3">Email</th><th className="p-3">Bergabung</th><th className="p-3">Status</th><th className="p-3"><span className="sr-only">Aksi</span></th></tr></thead>
          <tbody className="divide-y divide-line">
            {users.map(u => {
              const toggle = async () => {
                if (!u.suspended_at && !window.confirm(`Nonaktifkan ${u.name}? Semua barangnya ikut disembunyikan.`)) return;
                if (await attempt(() => api.put(`/admin/users/${u.id}/suspend`, { suspended: !u.suspended_at }), u.suspended_at ? 'Akun diaktifkan' : 'Akun dinonaktifkan')) reload();
              };
              return (
                <tr key={u.id}>
                  <td className="p-3 font-medium"><Link to={`/toko/${u.id}`} className="hover:underline">{u.name}</Link></td>
                  <td className="p-3">{u.email}</td>
                  <td className="p-3 whitespace-nowrap">{formatDate(u.created_at)}</td>
                  <td className="p-3">{u.role === 'admin' ? <span className="badge-gold">Admin</span> : u.suspended_at ? <span className="badge-red">Nonaktif</span> : <span className="badge-green">Aktif</span>}</td>
                  <td className="p-3 text-right">{u.role !== 'admin' && <button onClick={toggle} className={u.suspended_at ? 'btn-outline' : 'btn-danger'}>{u.suspended_at ? 'Aktifkan' : 'Nonaktifkan'}</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}</Section>
  );
};

const Products = () => {
  const { attempt } = useApp();
  return (
    <Section path="/admin/products">{(products, reload) => (products.length === 0 ? <Blank>Belum ada barang.</Blank> : (
      <ul className="card divide-y divide-line">
        {products.map(p => (
          <li key={p.id} className="p-3 flex items-center gap-3 text-sm">
            <ProductImage src={p.images?.[0]} className="w-12 h-12 rounded-lg shrink-0" />
            <div className="flex-1 min-w-0">
              <Link to={`/product/${p.id}`} className="font-medium hover:underline block truncate">{p.name}</Link>
              <p className="text-muted truncate">{rupiah(p.price)}, stok {p.stock}, {p.seller?.name}{p.status === 'inactive' && ' (disembunyikan)'}</p>
            </div>
            <button className="btn-icon hover:text-red-700" aria-label={`Hapus ${p.name}`} onClick={async () => {
              if (window.confirm(`Hapus "${p.name}"?`) && await attempt(() => api.delete(`/products/${p.id}`), 'Barang dihapus')) reload();
            }}><i className="fa-solid fa-trash-can" aria-hidden="true"></i></button>
          </li>
        ))}
      </ul>
    ))}</Section>
  );
};

const Orders = () => (
  <Section path="/admin/orders">{(orders, reload) => (
    <OrderList orders={orders} view="admin" onChanged={reload} empty={<Blank>Tidak ada pesanan di sini.</Blank>} />
  )}</Section>
);

const TABS = { Laporan: Reports, Pesanan: Orders, Barang: Products, Pengguna: Users };

const AdminDashboard = () => {
  const [tab, setTab] = useState('Laporan');
  const Current = TABS[tab];
  return (
    <div className="page">
      <h1 className="page-title mb-5">Dashboard admin</h1>
      <div className="flex gap-1 border-b border-line mb-5 overflow-x-auto" role="group" aria-label="Bagian admin">
        {Object.keys(TABS).map(t => (
          <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={`px-4 min-h-11 text-sm border-b-2 ${tab === t ? 'border-primary text-primary font-semibold' : 'border-transparent text-muted'}`}>{t}</button>
        ))}
      </div>
      <Current />
    </div>
  );
};

export default AdminDashboard;
