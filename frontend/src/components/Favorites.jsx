import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import ProductCard from './ProductCard';
import Reveal from './ui/Reveal';

const Favorites = () => {
  const { currentUser, products, addToCart, showToast } = useApp();
  const favoriteProducts = products.filter(p => p.is_favorite && p.status === 'active').slice(0, 12);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-bg-custom flex items-center justify-center px-6 pt-20 pb-16 font-sans">
        <div className="text-center max-w-md animate-fade-up">
          <div className="w-20 h-20 bg-white rounded-2xl border border-gray-100/80 flex items-center justify-center mx-auto mb-6 shadow-soft animate-float">
            <i className="fa-solid fa-heart text-2xl text-gray-300"></i>
          </div>
          <h2 className="text-2xl font-extrabold text-ink mb-2">Login Diperlukan</h2>
          <p className="text-gray-500 mb-8">Masuk untuk melihat favoritmu.</p>
          <Link to="/login" className="btn-primary">
            <i className="fa-solid fa-arrow-right-to-bracket"></i>
            Masuk
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-custom pt-20 md:pt-[140px] pb-24 font-sans">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink tracking-tight flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #FEE2E2, #FECACA)' }}>
              <i className="fa-solid fa-heart text-red-500 text-sm"></i>
            </span>
            Favorit
          </h1>
          <p className="text-gray-400 text-sm mt-2 font-medium flex items-center gap-2 ml-[52px]">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'linear-gradient(135deg, #486C26, #C9A44C)' }}></span>
            {favoriteProducts.length} barang
          </p>
        </div>

        {favoriteProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {favoriteProducts.map((p, i) => (
              <Reveal key={p.id} delay={Math.min(i, 8) * 60}>
                <ProductCard product={p} onAdd={addToCart} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-white rounded-3xl border border-gray-100/80 shadow-soft">
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 animate-float" style={{ background: 'linear-gradient(135deg, rgba(239,68,68,0.06), rgba(236,72,153,0.04))' }}>
              <i className="fa-solid fa-heart text-3xl text-gray-300"></i>
            </div>
            <p className="text-lg font-extrabold text-ink mb-1">Belum ada favorit</p>
            <p className="text-sm text-gray-400 mb-8">Tandai barang favorit dengan ikon hati.</p>
            <Link to="/products" className="btn-primary">
              <i className="fa-solid fa-store"></i>
              Jelajahi Barang
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Favorites;
