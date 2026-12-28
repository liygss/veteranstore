import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const ProductCard = ({ product, onAdd, view = 'grid' }) => {
  const navigate = useNavigate();
  const { currentUser, deleteProduct, showToast } = useApp();
  const [liked, setLiked] = useState(product.is_favorite || false);
  const [adding, setAdding] = useState(false);

  const isMine = !!currentUser && currentUser.id === product.seller_id;
  const canDelete = isMine || currentUser?.role === 'admin';
  const canBuy = product.status === 'active' && !isMine;

  const handleDelete = (e) => {
    e.stopPropagation();
    if (window.confirm(`Hapus "${product.name}"?`)) {
      deleteProduct(product.id);
    }
  };

  const handleLike = (e) => {
    e.stopPropagation();
    setLiked(!liked);
    if (!liked) showToast('Ditambahkan ke favorit!');
  };

  const handleAdd = (e) => {
    e.stopPropagation();
    setAdding(true);
    setTimeout(() => setAdding(false), 500);
    onAdd(product.id);
  };

  if (view === 'grid') {
    return (
      <div
        className="bg-white rounded-2xl p-3 shadow-soft border border-gray-100/80 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer group flex flex-col relative active:scale-[0.98]"
        style={{ transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}
        onClick={() => navigate('/product/' + product.id)}
        onMouseEnter={e => e.currentTarget.style.boxShadow = '0 20px 50px -12px rgba(22,33,15,0.15), 0 0 0 1px rgba(72,108,38,0.06)'}
        onMouseLeave={e => e.currentTarget.style.boxShadow = '0 2px 12px rgba(22,33,15,0.05)'}
      >
        <div className="relative overflow-hidden rounded-xl bg-gray-50 mb-3 aspect-square">
          <img
            src={product.images?.[0] || 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=400&auto=format&fit=crop'}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>

          {product.images?.length > 1 && (
            <div className="absolute top-2.5 right-2.5 backdrop-blur-sm text-white text-[9px] font-bold px-2 py-0.5 rounded-full z-10 flex items-center gap-1"
              style={{ background: 'linear-gradient(135deg, rgba(0,0,0,0.4), rgba(0,0,0,0.25))' }}>
              <i className="fa-solid fa-images text-[8px]"></i>
              {product.images.length}
            </div>
          )}

          <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
            <div className="flex gap-1">
              <span className="text-[8px] font-bold px-2 py-1 rounded-lg shadow-sm text-gold-dark" style={{ background: 'linear-gradient(135deg, rgba(233,217,166,0.95), rgba(201,164,76,0.85))' }}>Nego</span>
              <span className="text-[8px] font-bold px-2 py-1 rounded-lg shadow-sm text-white" style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.9), rgba(37,99,235,0.85))' }}>COD</span>
            </div>
            <span className="backdrop-blur-sm text-gray-600 text-[8px] font-bold px-2 py-1 rounded-lg shadow-sm w-fit" style={{ background: 'rgba(255,255,255,0.9)' }}>{product.condition || 'Baik'}</span>
          </div>

          {/* Heart button */}
          <button onClick={handleLike}
            className="absolute bottom-2 left-2 w-8 h-8 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm transition-all duration-300 z-20 group/heart"
            style={{ background: liked ? 'linear-gradient(135deg, #EF4444, #EC4899)' : 'rgba(255,255,255,0.9)' }}>
            <i className={`fa-${liked ? 'solid' : 'regular'} fa-heart text-xs transition-all duration-300 ${liked ? 'text-white scale-110' : 'text-gray-400 group-hover/heart:text-red-400'}`}></i>
          </button>

          {canDelete && (
            <button onClick={handleDelete}
              className="absolute bottom-2 right-2 w-7 h-7 backdrop-blur-sm text-red-500 rounded-full flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 hover:bg-red-500 hover:text-white transition-all duration-300 z-20 text-xs"
              style={{ background: 'rgba(255,255,255,0.9)' }}>
              <i className="fa-solid fa-trash-can"></i>
            </button>
          )}
        </div>

        <div className="flex-1 flex flex-col px-0.5">
          <h3 className="font-bold text-sm text-ink line-clamp-2 leading-tight mb-1 group-hover:text-primary transition-colors">
            {product.name}
          </h3>
          <span className="font-extrabold text-base mb-2 gradient-text price-num">
            Rp {product.price?.toLocaleString('id-ID')}
          </span>
          <div className="mt-auto flex justify-between items-end pt-2.5 border-t border-gray-50/80">
            <div className="flex items-center gap-1 text-[10px] font-semibold text-gray-400">
              <i className="fa-solid fa-location-dot text-gold-dark/60"></i>
              <span>UPN Jatim</span>
              {product.stock > 1 && <span className="text-gray-300">&middot; Stok {product.stock}</span>}
            </div>
            {isMine && <span className="text-[10px] font-bold text-primary">Barangmu</span>}
            {canBuy && (
              <button onClick={handleAdd}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 group/cart ${adding ? 'animate-pop' : ''}`}
                style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.08), rgba(201,164,76,0.08))' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'linear-gradient(135deg, #486C26, #2F4A1A)'; e.currentTarget.querySelector('i').style.color = 'white'; e.currentTarget.style.boxShadow = '0 4px 15px -3px rgba(72,108,38,0.4)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.querySelector('i').style.color = ''; e.currentTarget.style.boxShadow = ''; }}>
                <i className={`fa-solid ${adding ? 'fa-check text-white' : 'fa-cart-plus'} text-sm transition-colors ${adding ? 'text-white' : 'text-primary/40'}`}></i>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="bg-white rounded-2xl p-4 shadow-soft border border-gray-100/80 hover:-translate-y-1 transition-all duration-300 cursor-pointer group flex gap-4 active:scale-[0.99]"
      onClick={() => navigate('/product/' + product.id)}
      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 20px 50px -12px rgba(22,33,15,0.15), 0 0 0 1px rgba(72,108,38,0.06)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = '0 2px 12px rgba(22,33,15,0.05)'}
    >
      <div className="w-24 h-24 md:w-32 md:h-32 rounded-xl overflow-hidden bg-gray-50 flex-shrink-0 relative">
        <img src={product.images?.[0] || 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=400&auto=format&fit=crop'}
          alt={product.name} loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {product.images?.length > 1 && (
          <span className="absolute top-1.5 right-1.5 backdrop-blur-sm text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full z-10"
            style={{ background: 'linear-gradient(135deg, rgba(0,0,0,0.4), rgba(0,0,0,0.25))' }}>
            +{product.images.length - 1}
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[9px] font-bold text-primary px-2 py-0.5 rounded-full" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.1), rgba(201,164,76,0.08))' }}>{product.category || 'Lainnya'}</span>
            <span className="text-[9px] font-medium text-gray-400">{product.condition || 'Baik'}</span>
          </div>
          <h3 className="font-bold text-sm md:text-base text-ink line-clamp-1 group-hover:text-primary transition-colors">{product.name}</h3>
          <span className="font-extrabold text-base gradient-text price-num">Rp {product.price?.toLocaleString('id-ID')}</span>
        </div>
        <div className="flex items-center justify-between mt-2">
          <span className="text-[10px] text-gray-400"><i className="fa-solid fa-location-dot mr-1 text-gold-dark/60"></i>UPN Jatim</span>
          <div className="flex gap-1">
            {canDelete && (
              <button onClick={handleDelete}
                className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all text-xs">
                <i className="fa-solid fa-trash-can"></i>
              </button>
            )}
            {canBuy && (
              <button onClick={handleAdd}
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-white transition-all text-xs ${adding ? 'animate-pop' : ''}`}
                style={{ background: 'rgba(243,244,246,0.8)' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'linear-gradient(135deg, #486C26, #2F4A1A)'; e.currentTarget.style.boxShadow = '0 4px 15px -3px rgba(72,108,38,0.4)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.boxShadow = ''; }}>
                <i className={`fa-solid ${adding ? 'fa-check' : 'fa-cart-plus'}`}></i>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
