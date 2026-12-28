import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const Navbar = () => {
  const { currentUser, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenu(false);
    setSearchOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { path: '/', label: 'Beranda', icon: 'fa-house' },
    { path: '/products', label: 'Kategori', icon: 'fa-border-all' },
    { path: '/favorites', label: 'Favorit', icon: 'fa-heart' },
    { path: '/chat', label: 'Chat', icon: 'fa-comment-dots' },
    { path: '/orders', label: 'Pesanan', icon: 'fa-clipboard-list' },
  ];

  const categories = ['Aksesori & Gadget', 'Buku & Alat Tulis', 'Elektronik', 'Fashion', 'Alat Kuliah', 'Perabot Kos'];

  const handleSearch = (q) => {
    if (q?.trim()) {
      navigate(`/products?search=${encodeURIComponent(q.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  if (['/login', '/register', '/jual'].includes(location.pathname)) {
    return (
      <nav className="fixed top-0 left-0 w-full z-50 glass-vibrant border-b border-white/50 animate-slide-up">
        <div className="max-w-6xl mx-auto px-5 md:px-8 py-3.5 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#16210F] to-[#2D4A1A] flex items-center justify-center font-extrabold text-xs text-white shadow-md group-hover:shadow-glow-gold group-hover:rotate-6 transition-all duration-300">
              V<span className="text-gold">S</span>
            </div>
          </Link>
          <Link to="/" className="text-xs md:text-sm font-semibold text-gray-400 hover:text-ink transition-all duration-300 flex items-center gap-2 hover:gap-3">
            <i className="fa-solid fa-arrow-left text-xs"></i> Kembali
          </Link>
        </div>
      </nav>
    );
  }

  return (
    <>
      <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-500 ${scrolled ? 'glass-vibrant shadow-elevated' : 'bg-white/85 backdrop-blur-2xl'} border-b border-gray-100/50`}>
        {scrolled && (
          <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-gold/40 to-transparent"></div>
        )}

        <div className="hidden md:block border-b border-gray-50">
          <div className="max-w-6xl mx-auto px-5 md:px-8 flex justify-end items-center gap-5 py-1.5 text-[10px] text-gray-400">
            <span className="font-medium flex items-center gap-1.5">
              <i className="fa-solid fa-school text-[9px] text-gold-dark"></i> Thrift Market UPN Veteran Jatim
            </span>
            <button onClick={() => navigate('/jual')} className="hover:text-ink transition-all duration-300 font-bold flex items-center gap-1.5 group">
              <i className="fa-solid fa-store text-[9px] group-hover:text-gold-dark"></i> Mulai Berjualan
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-5 md:px-8">
          <div className="flex items-center gap-2 md:gap-3 h-14 md:h-15">
            <button onClick={() => setMobileMenu(!mobileMenu)}
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl hover:bg-primary/5 transition-all text-gray-500 flex-shrink-0">
              <i className={`fa-solid ${mobileMenu ? 'fa-xmark' : 'fa-bars'} text-lg transition-transform duration-300 ${mobileMenu ? 'rotate-90' : ''}`}></i>
            </button>

            <Link to="/" className="flex items-center gap-2.5 flex-shrink-0 group">
              <div className="w-8.5 h-8.5 rounded-xl bg-gradient-to-br from-[#16210F] to-[#2D4A1A] flex items-center justify-center font-extrabold text-[10px] text-white shadow-md group-hover:shadow-glow-gold group-hover:rotate-6 transition-all duration-300">
                V<span className="text-gold">S</span>
              </div>
              <div className="hidden sm:block">
                <span className="font-extrabold text-[13px] md:text-sm text-[#16210F] leading-none block tracking-tight">Veteran<span className="text-primary">Store</span></span>
                <span className="text-[7px] font-bold text-gold-dark uppercase tracking-[0.15em] leading-none">Thrift Market</span>
              </div>
            </Link>

            <div className="flex-1"></div>

            <div className="hidden md:flex items-center bg-gray-50/80 border border-gray-200/60 rounded-full pl-4 py-1.5 pr-1 focus-within:border-gold/50 transition-all hover:border-gray-300/80 w-56 lg:w-72 shadow-sm"
              style={{ boxShadow: 'none' }}>
              <input
                type="text" placeholder="Cari barang..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(searchQuery); }}
                className="w-full bg-transparent outline-none text-xs text-ink placeholder-gray-400/70 font-medium py-1"
              />
              <button onClick={() => handleSearch(searchQuery)}
                className="w-7 h-7 flex items-center justify-center text-white rounded-full hover:bg-primary transition-all duration-300 flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)' }}>
                <i className="fa-solid fa-magnifying-glass text-[9px]"></i>
              </button>
            </div>

            <div className="flex-1 md:flex-none"></div>

            <button onClick={() => setSearchOpen(!searchOpen)}
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl hover:bg-primary/5 transition-all text-gray-500 flex-shrink-0">
              <i className={`fa-solid ${searchOpen ? 'fa-xmark' : 'fa-magnifying-glass'} text-base transition-transform duration-300 ${searchOpen ? 'rotate-90' : ''}`}></i>
            </button>

            <div className="flex items-center gap-0.5 md:gap-1.5 flex-shrink-0">
              {currentUser ? (
                <>
                  <Link to="/cart" className="relative w-9 h-9 md:w-10 md:h-10 flex items-center justify-center rounded-xl hover:bg-primary/5 transition-all text-gray-500 hover:text-ink group">
                    <i className="fa-solid fa-bag-shopping text-[15px] md:text-base group-hover:scale-110 transition-transform duration-300"></i>
                  </Link>
                  <div className="relative group">
                    <button className="w-8 h-8 md:w-9 md:h-9 rounded-full overflow-hidden border-2 border-transparent hover:border-gold/50 transition-all duration-300 hover:shadow-glow-gold">
                      <img src={currentUser.avatar || `https://ui-avatars.com/api/?name=${currentUser.name}&background=16210F&color=fff&bold=true&size=80`} alt="" className="w-full h-full object-cover" />
                    </button>
                    <div className="absolute right-0 top-12 bg-white border border-gray-100/80 shadow-lift rounded-2xl w-56 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 hidden md:block">
                      <div className="px-4 py-3 border-b border-gray-50">
                        <p className="text-sm font-bold text-ink truncate">{currentUser.name}</p>
                        <p className="text-[11px] text-gray-400">{currentUser.role === 'admin' ? 'Admin' : 'Mahasiswa'}</p>
                      </div>
                      <div className="py-1.5">
                        <Link to="/seller" className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-primary/5 transition-all">
                          <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-xs"><i className="fa-solid fa-store text-primary"></i></div>Toko Saya
                        </Link>
                        <Link to="/orders" className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-primary/5 transition-all">
                          <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-xs"><i className="fa-solid fa-clipboard-list text-primary"></i></div>Pesanan Saya
                        </Link>
                      </div>
                      <div className="border-t border-gray-50 pt-1.5 px-2">
                        <button onClick={() => { logout(); navigate('/'); }} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-red-500 hover:bg-red-50/80 transition-all rounded-xl">
                          <div className="w-7 h-7 rounded-lg bg-red-50/80 flex items-center justify-center text-xs"><i className="fa-solid fa-arrow-right-from-bracket text-red-400"></i></div>Keluar
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex gap-1.5">
                  <Link to="/login" className="text-[11px] md:text-xs font-bold text-ink border-[1.5px] border-ink/70 px-4 md:px-5 py-1.5 md:py-2 rounded-full hover:bg-ink hover:text-white transition-all duration-300">
                    Masuk
                  </Link>
                  <Link to="/register" className="text-[11px] md:text-xs font-bold text-white px-4 md:px-5 py-1.5 md:py-2 rounded-full transition-all duration-300 hidden sm:block shadow-sm hover:shadow-glow-gold hover:-translate-y-0.5"
                    style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)' }}>
                    Daftar
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="hidden md:flex justify-center border-t border-gray-50/80">
          <div className="flex items-center gap-0.5 px-2">
            {navLinks.map(link => {
              const isActive = location.pathname === link.path;
              return (
                <Link key={link.path} to={link.path}
                  className={`flex items-center gap-1.5 text-[11px] font-semibold py-2.5 px-4 rounded-lg transition-all relative ${isActive ? 'text-primary bg-primary/5' : 'text-gray-400 hover:text-ink hover:bg-gray-50/80'}`}>
                  <i className={`fa-solid ${link.icon} text-[10px] ${isActive ? 'text-primary' : ''}`}></i>
                  {link.label}
                  {isActive && <span className="absolute bottom-0 left-4 right-4 h-[2px] rounded-full" style={{ background: 'linear-gradient(90deg, #486C26, #C9A44C)' }}></span>}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {searchOpen && (
        <div className="md:hidden fixed top-[52px] left-0 right-0 bg-white/95 backdrop-blur-2xl border-b border-gray-100/50 px-5 py-3 shadow-lg z-50 animate-slide-up">
          <div className="flex items-center gap-2 bg-gray-50/80 border border-gray-200/60 rounded-full pl-4 pr-1 py-1">
            <input type="text" placeholder="Cari barang..." value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(searchQuery); }}
              className="flex-1 bg-transparent outline-none text-sm text-ink placeholder-gray-400/70 font-medium py-2"
              autoFocus
            />
            <button onClick={() => handleSearch(searchQuery)}
              className="w-8 h-8 flex items-center justify-center text-white rounded-full hover:bg-primary transition-all duration-300"
              style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)' }}>
              <i className="fa-solid fa-magnifying-glass text-xs"></i>
            </button>
          </div>
        </div>
      )}

      {mobileMenu && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={() => setMobileMenu(false)}></div>
          <div className="absolute top-0 left-0 w-72 h-full bg-white shadow-2xl animate-scale-in pt-16 pb-8 overflow-y-auto">
            <div className="px-4 pt-3 pb-4 border-b border-gray-50">
              <div className="flex items-center gap-3 px-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#16210F] to-[#2D4A1A] flex items-center justify-center font-extrabold text-sm text-white shadow-md animate-glow-pulse">
                  V<span className="text-gold">S</span>
                </div>
                <div>
                  <p className="text-sm font-extrabold text-ink tracking-tight">Veteran<span className="text-primary">Store</span></p>
                  <p className="text-[8px] font-bold text-gold-dark uppercase tracking-[0.15em]">Thrift Market UPN</p>
                </div>
              </div>
            </div>
            <div className="px-4 pt-4 space-y-0.5">
              {navLinks.map(link => {
                const isActive = location.pathname === link.path;
                return (
                  <Link key={link.path} to={link.path} onClick={() => setMobileMenu(false)}
                    className={`flex items-center gap-3.5 px-3 py-3 rounded-xl text-sm font-bold transition-all duration-300 ${isActive ? 'text-primary' : 'text-gray-500 hover:bg-gray-50'}`}
                    style={isActive ? { background: 'linear-gradient(135deg, rgba(72,108,38,0.08), rgba(201,164,76,0.06))' } : {}}>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 ${isActive ? 'text-white shadow-md' : 'bg-gray-100/80 text-gray-400'}`}
                      style={isActive ? { background: 'linear-gradient(135deg, #486C26, #2F4A1A)' } : {}}>
                      <i className={`fa-solid ${link.icon} text-sm`}></i>
                    </div>
                    {link.label}
                    {isActive && <span className="ml-auto w-1.5 h-1.5 rounded-full" style={{ background: 'linear-gradient(135deg, #486C26, #C9A44C)' }}></span>}
                  </Link>
                );
              })}
            </div>
            <div className="border-t border-gray-100/80 mt-4 pt-4 px-4">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-gray-300 px-3 mb-2.5">Kategori</p>
              <div className="flex flex-wrap gap-1.5 px-3">
                {categories.map(c => (
                  <button key={c} onClick={() => { navigate(`/products?cat=${c}`); setMobileMenu(false); }}
                    className="px-3 py-1.5 bg-gray-50/80 rounded-lg text-[11px] font-semibold text-gray-500 hover:text-white transition-all duration-300"
                    style={{ '--hover-bg': 'linear-gradient(135deg, #486C26, #2F4A1A)' }}
                    onMouseEnter={e => { e.target.style.background = 'linear-gradient(135deg, #486C26, #2F4A1A)'; }}
                    onMouseLeave={e => { e.target.style.background = ''; e.target.classList.add('bg-gray-50/80'); }}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            {currentUser && (
              <div className="border-t border-gray-100/80 mt-4 pt-4 px-4">
                <div className="flex items-center gap-3 px-3 mb-3">
                  <img src={currentUser.avatar || `https://ui-avatars.com/api/?name=${currentUser.name}&background=16210F&color=fff&bold=true`} alt="" className="w-9 h-9 rounded-lg object-cover border-2 border-gold/30" />
                  <div>
                    <p className="text-sm font-bold text-ink">{currentUser.name}</p>
                    <p className="text-[10px] text-gray-400">{currentUser.role === 'admin' ? 'Admin' : 'Mahasiswa'}</p>
                  </div>
                </div>
                <Link to="/seller" onClick={() => setMobileMenu(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50 transition-all">
                  <i className="fa-solid fa-store text-primary w-5"></i> Toko Saya
                </Link>
                <Link to="/orders" onClick={() => setMobileMenu(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50 transition-all">
                  <i className="fa-solid fa-clipboard-list text-primary w-5"></i> Pesanan Saya
                </Link>
                <button onClick={() => { logout(); navigate('/'); setMobileMenu(false); }} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-red-500 hover:bg-red-50/80 w-full text-left transition-all">
                  <i className="fa-solid fa-arrow-right-from-bracket w-5"></i> Keluar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="md:hidden fixed bottom-0 left-0 w-full bg-white/95 backdrop-blur-2xl border-t border-gray-100/50 z-50 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="flex justify-around items-center py-1.5 px-1">
          {navLinks.filter(l => l.path !== '/favorites' || currentUser).slice(0, 5).map(link => {
            const isActive = location.pathname === link.path;
            return (
              <Link key={link.path} to={link.path} className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all relative">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-300 ${isActive ? '' : ''}`}
                  style={isActive ? { background: 'linear-gradient(135deg, rgba(72,108,38,0.12), rgba(201,164,76,0.1))' } : {}}>
                  <i className={`fa-solid ${link.icon} text-[13px] transition-colors duration-300 ${isActive ? 'animate-pop' : ''}`} style={isActive ? { color: '#486C26' } : { color: '#9CA3AF' }}></i>
                </div>
                <span className="text-[8px] font-bold tracking-wide transition-colors duration-300" style={isActive ? { color: '#486C26' } : { color: '#9CA3AF' }}>{link.label}</span>
                {isActive && (
                  <div className="absolute -top-1.5 w-6 h-[2px] rounded-full" style={{ background: 'linear-gradient(90deg, #486C26, #C9A44C)' }}></div>
                )}
              </Link>
            );
          })}
          {currentUser && (
            <Link to="/seller" className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all relative">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center">
                <i className="fa-solid fa-store text-[13px]" style={{ color: location.pathname === '/seller' ? '#486C26' : '#9CA3AF' }}></i>
              </div>
              <span className="text-[8px] font-bold tracking-wide" style={{ color: location.pathname === '/seller' ? '#486C26' : '#9CA3AF' }}>Toko</span>
            </Link>
          )}
        </div>
      </div>
    </>
  );
};

export default Navbar;
