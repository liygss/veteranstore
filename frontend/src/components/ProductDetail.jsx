import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import Reveal from './ui/Reveal';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, addToCart, currentUser, showToast } = useApp();
  const product = products.find(p => p.id === id);
  const [currentImg, setCurrentImg] = useState(0);

  if (!product) {
    return (
      <div className="min-h-screen bg-bg-custom flex items-center justify-center px-6 pt-20 pb-16">
        <div className="text-center">
          <div className="w-20 h-20 bg-white rounded-2xl border border-gray-100/80 flex items-center justify-center mx-auto mb-5 shadow-soft animate-float">
            <i className="fa-solid fa-circle-question text-3xl text-gray-300"></i>
          </div>
          <h2 className="text-2xl font-extrabold text-ink mb-2">Barang Tidak Ditemukan</h2>
          <p className="text-gray-500 mb-8">Mungkin barang ini sudah dihapus atau tidak tersedia.</p>
          <Link to="/products" className="btn-primary">
            <i className="fa-solid fa-arrow-left"></i>
            Kembali
          </Link>
        </div>
      </div>
    );
  }

  const handleAdd = () => {
    if (!currentUser) {
      showToast('Login dulu!');
      navigate('/login');
      return;
    }
    addToCart(product.id);
  };

  const images = product.images?.length > 0 ? product.images : ['https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=600&auto=format&fit=crop'];

  return (
    <div className="min-h-screen bg-bg-custom pt-20 md:pt-[140px] pb-16 font-sans">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-ink transition-all duration-300 mb-6 group hover:gap-3">
          <i className="fa-solid fa-arrow-left text-xs group-hover:-translate-x-1 transition-transform"></i>
          Kembali
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14">
          {/* Images */}
          <Reveal className="space-y-4">
            <div className="aspect-square rounded-3xl overflow-hidden bg-gray-50 border border-gray-100/80 shadow-soft relative">
              <img
                src={images[currentImg]}
                alt={product.name}
                className="w-full h-full object-cover transition-all duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent pointer-events-none"></div>
              {images.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
                  {images.map((_, i) => (
                    <button key={i} onClick={() => setCurrentImg(i)}
                      className={`transition-all duration-500 rounded-full ${currentImg === i ? 'w-8 h-2 shadow-lg' : 'w-2 h-2 bg-white/50 hover:bg-white/80'}`}
                      style={currentImg === i ? { background: 'linear-gradient(90deg, #C9A44C, #486C26)' } : {}}
                    />
                  ))}
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentImg(i)}
                    className={`w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all duration-300 ${
                      currentImg === i ? 'shadow-md scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                    style={currentImg === i ? { borderColor: '#486C26', boxShadow: '0 4px 15px -3px rgba(72,108,38,0.3)' } : {}}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </Reveal>

          {/* Info */}
          <Reveal delay={120}>
            <div className="flex items-center gap-2 mb-3">
              <span className="badge-green">{product.category}</span>
              <span className="badge-gray">{product.condition || 'Baik'}</span>
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-ink leading-tight mb-4 tracking-tight">
              {product.name}
            </h1>

            <p className="text-3xl font-extrabold mb-6 gradient-text price-num">
              Rp {product.price?.toLocaleString('id-ID')}
            </p>

            <div className="bg-white rounded-2xl p-5 border border-gray-100/80 shadow-soft mb-5 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, #486C26, #C9A44C, #486C26)' }}></div>
              <h3 className="font-bold text-sm text-gray-400 uppercase tracking-[0.1em] mb-3">Deskripsi</h3>
              <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                {product.description || 'Tidak ada deskripsi.'}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-100/80 shadow-soft mb-8 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, #C9A44C, #486C26, #C9A44C)' }}></div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-400 text-xs font-medium">Penjual</p>
                  <p className="font-bold text-ink">{product.seller_name || 'Mahasiswa UPN'}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs font-medium">Lokasi</p>
                  <p className="font-bold text-ink">UPN Veteran Jatim</p>
                </div>
              </div>
            </div>

            <button
              onClick={handleAdd}
              className="w-full text-white py-4 rounded-2xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-3 active:scale-[0.98] group"
              style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)', boxShadow: '0 8px 30px -5px rgba(22,33,15,0.5)' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'linear-gradient(135deg, #486C26, #2F4A1A)'; e.currentTarget.style.boxShadow = '0 14px 40px -5px rgba(72,108,38,0.5), 0 0 30px rgba(201,164,76,0.15)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg, #16210F, #2D4A1A)'; e.currentTarget.style.boxShadow = '0 8px 30px -5px rgba(22,33,15,0.5)'; e.currentTarget.style.transform = ''; }}>
              <i className="fa-solid fa-cart-plus group-hover:scale-110 transition-transform"></i>
              Tambah ke Keranjang
            </button>
          </Reveal>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
