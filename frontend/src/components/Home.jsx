import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import { CATEGORIES } from '../constants';
import { productsUrl } from '../utils';
import twintower from '../assets/twintower.webp';
import ProductCard from './ProductCard';
import { Empty, LoadError, ProductGridSkeleton } from './ui/States';

const Home = () => {
  const newest = useFetch('/products?limit=12');
  const popular = useFetch('/products?sort=popular&limit=4');
  const bestSellers = (popular.data?.items || []).filter(p => p.sold_count > 0);

  return (
    <>
      <section className="relative bg-primary-dark text-white">
        <img src={twintower} alt="" className="absolute inset-0 w-full h-full object-cover" fetchPriority="high" />
        <div className="absolute inset-0 bg-ink/75"></div>
        <div className="container-page relative py-10 md:py-16">
          <h1 className="text-3xl md:text-5xl font-bold max-w-2xl leading-tight">Jual beli barang antar mahasiswa UPN Jatim</h1>
          <p className="mt-3 text-white/90 max-w-xl">Buku, alat kuliah, sampai perabot kos. Pesan di sini, ketemuan di kampus.</p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link to="/products" className="btn-gold">Lihat semua barang</Link>
            <Link to="/jual" className="btn bg-white/15 text-white border border-white/50 hover:bg-white/25">Jual barangmu</Link>
          </div>
        </div>
      </section>

      <div className="container-page">
        <section aria-labelledby="kategori" className="pt-8">
          <h2 id="kategori" className="section-title mb-4">Kategori</h2>
          <ul className="grid grid-cols-4 md:grid-cols-7 gap-2 md:gap-3">
            {CATEGORIES.map(c => (
              <li key={c.name}>
                <Link to={productsUrl({ category: c.name })} className="flex flex-col items-center text-center gap-2 rounded-xl py-3 px-1 hover:bg-white">
                  <span className="w-12 h-12 rounded-xl bg-primary-light text-primary-dark flex items-center justify-center text-lg">
                    <i className={`fa-solid ${c.icon}`} aria-hidden="true"></i>
                  </span>
                  <span className="text-xs md:text-sm font-medium leading-tight">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {bestSellers.length > 0 && (
          <section aria-labelledby="terlaris" className="pt-10">
            <h2 id="terlaris" className="section-title mb-4">Paling banyak terjual</h2>
            <div className="product-grid">{bestSellers.map(p => <ProductCard key={p.id} product={p} />)}</div>
          </section>
        )}

        <section aria-labelledby="terbaru" className="pt-10">
          <div className="flex items-baseline justify-between mb-4">
            <h2 id="terbaru" className="section-title">Baru dipasang</h2>
            <Link to="/products" className="link text-sm">Lihat semua</Link>
          </div>
          {newest.loading ? <ProductGridSkeleton />
            : newest.error ? <LoadError message={newest.error} onRetry={newest.reload} />
            : newest.data.items.length > 0
              ? <div className="product-grid">{newest.data.items.map(p => <ProductCard key={p.id} product={p} />)}</div>
              : <Empty icon="fa-box-open" title="Belum ada barang dijual" text="Punya barang yang sudah tidak terpakai? Pasang di sini dan jadi penjual pertama." to="/jual" action="Jual barang" />}
        </section>

        <section aria-labelledby="cara" className="mt-12 card p-6 md:p-8 md:grid md:grid-cols-[1fr_2fr] gap-8">
          <div>
            <h2 id="cara" className="section-title">Cara transaksinya</h2>
            <p className="text-sm text-muted mt-2">Uang dibayar langsung ke penjual, tidak lewat Veteran Store. Bayar setelah barang kamu cek.</p>
            <Link to="/bantuan" className="link text-sm inline-block mt-3">Tips transaksi aman</Link>
          </div>
          <ol className="mt-5 md:mt-0 space-y-3 text-sm list-decimal pl-5 marker:font-bold marker:text-primary">
            <li>Pesan barang, lalu pilih COD di kampus atau diantar ke alamatmu.</li>
            <li>Penjual menerima pesanan paling lambat 3 hari. Lewat dari itu pesanan batal sendiri.</li>
            <li>Atur waktu ketemuan lewat chat atau WhatsApp.</li>
            <li>Cek barang, bayar, lalu tekan &ldquo;Barang sudah diterima&rdquo;.</li>
            <li>Beri ulasan supaya mahasiswa lain tahu penjualnya bisa dipercaya.</li>
          </ol>
        </section>
      </div>
    </>
  );
};

export default Home;
