import { useSearchParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import { CATEGORIES, CONDITIONS } from '../constants';
import ProductCard from './ProductCard';
import { Empty, LoadError, ProductGridSkeleton } from './ui/States';

const FILTERS = ['q', 'category', 'condition', 'min', 'max', 'sort'];

// Semua filter disimpan di URL supaya bisa dibagikan dan tombol kembali berfungsi
const ProductsPage = () => {
  const [params, setParams] = useSearchParams();
  const get = (key) => params.get(key) || '';
  const page = Math.max(1, parseInt(get('page'), 10) || 1);

  const query = new URLSearchParams({ page });
  FILTERS.forEach(key => { if (get(key)) query.set(key, get(key)); });
  const { data, loading, error, reload } = useFetch(`/products?${query}`);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next);
  };
  const goTo = (n) => {
    const next = new URLSearchParams(params);
    next.set('page', n);
    setParams(next);
    window.scrollTo(0, 0);
  };
  const applyPrice = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    update({ min: form.get('min'), max: form.get('max') });
  };

  const filtered = ['q', 'category', 'condition', 'min', 'max'].some(get);
  const pages = data ? Math.ceil(data.total / data.limit) : 0;

  return (
    <div className="page">
      <h1 className="page-title">{get('q') ? `Hasil untuk "${get('q')}"` : get('category') || 'Semua barang'}</h1>
      <p className="text-sm text-muted mt-1" aria-live="polite">{data ? `${data.total} barang` : 'Mencari barang...'}</p>

      <div className="card p-4 my-5 flex flex-wrap items-end gap-3">
        <label className="flex-1 min-w-36">
          <span className="label">Kategori</span>
          <select className="input" value={get('category')} onChange={e => update({ category: e.target.value })}>
            <option value="">Semua</option>
            {CATEGORIES.map(c => <option key={c.name}>{c.name}</option>)}
          </select>
        </label>
        <label className="flex-1 min-w-36">
          <span className="label">Kondisi</span>
          <select className="input" value={get('condition')} onChange={e => update({ condition: e.target.value })}>
            <option value="">Semua</option>
            {CONDITIONS.map(c => <option key={c}>{c}</option>)}
          </select>
        </label>
        <form key={`${get('min')}-${get('max')}`} onSubmit={applyPrice} className="flex items-end gap-2 basis-full sm:basis-auto">
          <label className="flex-1 sm:w-28"><span className="label">Harga min</span>
            <input name="min" type="number" min="0" inputMode="numeric" defaultValue={get('min')} placeholder="0" className="input" /></label>
          <label className="flex-1 sm:w-28"><span className="label">Harga maks</span>
            <input name="max" type="number" min="0" inputMode="numeric" defaultValue={get('max')} placeholder="100000" className="input" /></label>
          <button className="btn-outline px-4">Terapkan</button>
        </form>
        <label className="flex-1 min-w-36">
          <span className="label">Urutkan</span>
          <select className="input" value={get('sort') || 'newest'} onChange={e => update({ sort: e.target.value })}>
            <option value="newest">Terbaru</option>
            <option value="popular">Terlaris</option>
            <option value="price-low">Harga terendah</option>
            <option value="price-high">Harga tertinggi</option>
          </select>
        </label>
        {filtered && <button onClick={() => setParams({})} className="link text-sm min-h-11 px-2">Hapus filter</button>}
      </div>

      {loading ? <ProductGridSkeleton />
        : error ? <LoadError message={error} onRetry={reload} />
        : data.items.length > 0
          ? <div className="product-grid">{data.items.map(p => <ProductCard key={p.id} product={p} />)}</div>
          : filtered
            ? <Empty icon="fa-magnifying-glass" title="Tidak ada barang yang cocok" text="Coba kata kunci yang lebih umum atau longgarkan filternya." to="/products" action="Hapus semua filter" />
            : <Empty icon="fa-box-open" title="Belum ada barang dijual" text="Jadilah yang pertama memasang barang di sini." to="/jual" action="Jual barang" />}

      {pages > 1 && (
        <nav aria-label="Halaman" className="flex items-center justify-center gap-4 mt-8">
          <button disabled={page <= 1} onClick={() => goTo(page - 1)} className="btn-outline">Sebelumnya</button>
          <span className="text-sm">Halaman {page} dari {pages}</span>
          <button disabled={page >= pages} onClick={() => goTo(page + 1)} className="btn-outline">Berikutnya</button>
        </nav>
      )}
    </div>
  );
};

export default ProductsPage;
