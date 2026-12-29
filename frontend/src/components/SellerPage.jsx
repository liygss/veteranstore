import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/useApp';
import useFetch from '../hooks/useFetch';
import { formatDate } from '../utils';
import ProductCard from './ProductCard';
import Avatar from './ui/Avatar';
import Stars from './ui/Stars';
import { Empty, LoadError, Loading, ProductGridSkeleton } from './ui/States';

const SellerPage = () => {
  const { id } = useParams();
  const { currentUser } = useApp();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, parseInt(params.get('page'), 10) || 1);
  const { data: seller, loading, error, reload } = useFetch(`/sellers/${id}`);
  const products = useFetch(`/products?seller=${id}&page=${page}`);

  if (loading) return <Loading text="Memuat toko..." />;
  if (!seller) return <div className="page"><LoadError message={error} onRetry={reload} /></div>;
  const pages = products.data ? Math.ceil(products.data.total / products.data.limit) : 0;

  return (
    <div className="page">
      <header className="card p-5 flex flex-wrap items-center gap-4">
        <Avatar user={seller} className="w-16 h-16 text-xl" />
        <div className="flex-1 min-w-48">
          <h1 className="text-xl font-bold">{seller.name}</h1>
          <p className="text-sm text-muted">{seller.faculty && `${seller.faculty} · `}Bergabung {formatDate(seller.created_at)}</p>
          {seller.bio && <p className="text-sm mt-2 wrap-anywhere">{seller.bio}</p>}
        </div>
        <dl className="flex gap-6 text-sm">
          <div><dt className="text-muted">Rating</dt><dd className="font-semibold">{seller.stats.rating_count > 0 ? `${seller.stats.rating_avg} (${seller.stats.rating_count})` : 'Belum ada'}</dd></div>
          <div><dt className="text-muted">Pesanan selesai</dt><dd className="font-semibold">{seller.stats.completed_orders}</dd></div>
        </dl>
        {currentUser?.id !== id && <Link to={`/chat/${id}`} className="btn-outline"><i className="fa-solid fa-comment-dots" aria-hidden="true"></i>Chat penjual</Link>}
      </header>

      <h2 className="section-title mt-8 mb-4">Barang dijual</h2>
      {products.loading ? <ProductGridSkeleton count={4} />
        : products.error ? <LoadError message={products.error} onRetry={products.reload} />
        : products.data.items.length > 0
          ? <div className="product-grid">{products.data.items.map(p => <ProductCard key={p.id} product={p} />)}</div>
          : <Empty icon="fa-box-open" title="Tidak ada barang" text="Penjual ini sedang tidak menjual apa pun." />}
      {pages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-6">
          <button className="btn-outline" disabled={page <= 1} onClick={() => setParams({ page: page - 1 })}>Sebelumnya</button>
          <span className="text-sm">Halaman {page} dari {pages}</span>
          <button className="btn-outline" disabled={page >= pages} onClick={() => setParams({ page: page + 1 })}>Berikutnya</button>
        </div>
      )}

      <h2 className="section-title mt-10 mb-4">Ulasan pembeli</h2>
      {seller.reviews.length === 0 ? <p className="text-sm text-muted">Belum ada ulasan. Ulasan muncul setelah pembeli menyelesaikan pesanan.</p> : (
        <ul className="space-y-3">
          {seller.reviews.map(r => (
            <li key={r.id} className="card p-4">
              <div className="flex items-center gap-3">
                <Avatar user={r.buyer} />
                <div><p className="text-sm font-semibold">{r.buyer?.name || 'Pengguna'}</p><p className="text-xs text-muted">{formatDate(r.created_at)}</p></div>
                <Stars value={r.rating} className="ml-auto text-sm" />
              </div>
              {r.comment && <p className="text-sm mt-3 whitespace-pre-wrap wrap-anywhere">{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default SellerPage;
