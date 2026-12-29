import { useApp } from '../context/useApp';
import useFetch from '../hooks/useFetch';
import ProductCard from './ProductCard';
import { Empty, LoadError, ProductGridSkeleton } from './ui/States';

const Favorites = () => {
  const { favorites } = useApp();
  const { data, loading, error, reload } = useFetch('/favorites');
  const items = (data || []).filter(p => favorites.has(p.id));

  return (
    <div className="page">
      <h1 className="page-title mb-5">Favorit</h1>
      {loading ? <ProductGridSkeleton count={4} />
        : error ? <LoadError message={error} onRetry={reload} />
        : items.length > 0
          ? <div className="product-grid">{items.map(p => <ProductCard key={p.id} product={p} />)}</div>
          : <Empty icon="fa-heart" title="Belum ada favorit" text="Tekan ikon hati di barang yang kamu incar supaya mudah ditemukan lagi." to="/products" action="Jelajahi barang" />}
    </div>
  );
};

export default Favorites;
