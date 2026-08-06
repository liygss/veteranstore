import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useLocation } from 'react-router-dom';
import ProductCard from './ProductCard';
import Reveal from './ui/Reveal';

const ProductsPage = () => {
  const { products, addToCart } = useApp();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const catFilter = params.get('cat') || '';
  const searchParam = params.get('search') || '';

  const [search, setSearch] = useState(searchParam);
  const [category, setCategory] = useState(catFilter);
  const [sort, setSort] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    setCategory(catFilter);
    setSearch(searchParam);
  }, [catFilter, searchParam]);

  const filtered = products.filter(p => {
    if (p.status !== 'active') return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (category && p.category !== category) return false;
    return true;
  }).sort((a, b) => {
    if (sort === 'newest') return new Date(b.created_at) - new Date(a.created_at);
    if (sort === 'price-low') return a.price - b.price;
    if (sort === 'price-high') return b.price - a.price;
    return 0;
  });

  const categories = [...new Set(products.map(p => p.category).filter(Boolean))];
  const activeCategoryImages = {
    'Aksesori & Gadget': '📱',
    'Buku & Alat Tulis': '📚',
    'Elektronik': '💻',
    'Fashion': '👕',
    'Alat Kuliah': '✏️',
    'Perabot Kos': '🛏️',
  };

  return (
    <div className="min-h-screen bg-bg-custom pt-20 md:pt-[140px] pb-24 font-sans">

      {/* HEADER */}
      <div className="max-w-6xl mx-auto px-5 md:px-8 mb-6 md:mb-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <Reveal>
            <div className="flex items-center gap-2 text-[10px] font-bold text-primary uppercase tracking-[0.2em] mb-1">
              <i className="fa-solid fa-border-all text-[10px]"></i>
              Koleksi
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold text-ink tracking-tight">Koleksi <span className="gradient-text">Barang</span></h1>
            <p className="text-gray-400 text-xs md:text-sm mt-1 font-medium flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'linear-gradient(135deg, #486C26, #C9A44C)' }}></span>
              {filtered.length} produk ditemukan
            </p>
          </Reveal>

          <Reveal className="flex items-center gap-2" delay={120}>
            <div className="bg-white border border-gray-100/80 rounded-xl p-1 flex shadow-soft">
              <button onClick={() => setViewMode('grid')}
                className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${viewMode === 'grid' ? 'bg-ink text-white shadow-sm' : 'text-gray-400 hover:text-ink'}`}>
                <i className="fa-solid fa-grid-2 text-xs"></i>
              </button>
              <button onClick={() => setViewMode('list')}
                className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${viewMode === 'list' ? 'bg-ink text-white shadow-sm' : 'text-gray-400 hover:text-ink'}`}>
                <i className="fa-solid fa-list text-xs"></i>
              </button>
            </div>
            <button onClick={() => setShowFilters(!showFilters)}
              className="md:hidden w-9 h-9 border border-gray-100/80 rounded-xl flex items-center justify-center text-gray-400 hover:border-primary hover:text-primary transition-all bg-white shadow-soft">
              <i className="fa-solid fa-sliders text-xs"></i>
            </button>
          </Reveal>
        </div>
      </div>

      {/* SEARCH + FILTERS */}
      <div className="max-w-6xl mx-auto px-5 md:px-8 mb-6 md:mb-8">
        <Reveal className="flex flex-wrap gap-2 mb-5">
          <button
            onClick={() => setCategory('')}
            className={`px-4 py-2 rounded-full text-[11px] md:text-xs font-bold border transition-all ${
              !category ? 'bg-ink text-white border-ink shadow-sm' : 'bg-white text-gray-500 border-gray-200/60 hover:border-primary hover:text-primary'
            }`}
          >
            Semua
          </button>
          {categories.map(c => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-4 py-2 rounded-full text-[11px] md:text-xs font-bold border transition-all flex items-center gap-1.5 ${
                category === c ? 'bg-ink text-white border-ink shadow-sm' : 'bg-white text-gray-500 border-gray-200/60 hover:border-primary hover:text-primary'
              }`}
            >
              <span>{activeCategoryImages[c] || '📦'}</span>
              {c}
            </button>
          ))}
        </Reveal>

        <Reveal delay={100} className="bg-white rounded-2xl p-3 md:p-4 shadow-soft border border-gray-100/80 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <input type="text" placeholder="Cari barang..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 md:py-3 bg-gray-50/80 border border-gray-200/60 rounded-2xl text-xs md:text-sm outline-none focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/8 transition-all"
            />
            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400/60 text-xs"></i>
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 text-xs">
                <i className="fa-solid fa-xmark"></i>
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              className="flex-1 md:w-auto py-2.5 md:py-3 px-3 md:px-4 bg-gray-50/80 border border-gray-200/60 rounded-2xl text-xs md:text-sm font-medium outline-none focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/8 transition-all text-gray-600">
              <option value="">Semua Kategori</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)}
              className="flex-1 md:w-auto py-2.5 md:py-3 px-3 md:px-4 bg-gray-50/80 border border-gray-200/60 rounded-2xl text-xs md:text-sm font-medium outline-none focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/8 transition-all text-gray-600">
              <option value="newest">Terbaru</option>
              <option value="price-low">Harga ↑</option>
              <option value="price-high">Harga ↓</option>
            </select>
          </div>
        </Reveal>
      </div>

      {/* PRODUCTS */}
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        {filtered.length > 0 ? (
          <div className={viewMode === 'grid'
            ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5"
            : "space-y-3"
          }>
            {filtered.map((p, i) => (
              <Reveal key={p.id} delay={Math.min(i, 8) * 60}>
                <ProductCard product={p} onAdd={addToCart} view={viewMode} />
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal className="text-center py-20 md:py-28 bg-white rounded-3xl border border-gray-100/80 shadow-sm flex flex-col items-center">
            <div className="w-16 h-16 md:w-20 md:h-20 bg-primary-light rounded-full flex items-center justify-center mb-4 md:mb-6">
              <i className="fa-solid fa-box-open text-2xl md:text-3xl text-primary/25"></i>
            </div>
            <h3 className="font-extrabold text-ink text-lg md:text-xl mb-1 md:mb-2">Barang tidak ditemukan</h3>
            <p className="text-gray-400 text-sm max-w-xs mb-2">Coba kata kunci atau filter lain.</p>
            {(search || category) && (
              <button onClick={() => { setSearch(''); setCategory(''); }}
                className="text-xs font-bold text-primary hover:underline mt-2">
                Reset semua filter
              </button>
            )}
          </Reveal>
        )}
      </div>
    </div>
  );
};

export default ProductsPage;
