import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/useApp';
import { CATEGORIES } from '../constants';
import { productsUrl } from '../utils';
import Avatar from './ui/Avatar';

const Logo = () => (
  <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="Veteran Store, beranda">
    <span className="w-9 h-9 rounded-lg bg-primary-dark text-white font-display font-bold text-sm flex items-center justify-center">
      V<span className="text-gold">S</span>
    </span>
    <span className="hidden md:block font-display font-bold">Veteran<span className="text-primary">Store</span></span>
  </Link>
);

const Count = ({ n }) => n > 0 && (
  <span className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 rounded-full bg-red-700 text-white text-[11px] font-bold flex items-center justify-center" aria-hidden="true">
    {n > 99 ? '99+' : n}
  </span>
);

const IconLink = ({ to, icon, label, count, className = '' }) => (
  <Link to={to} className={`btn-icon relative ${className}`} aria-label={count ? `${label}, ${count} baru` : label} title={label}>
    <i className={`fa-solid ${icon} text-lg`} aria-hidden="true"></i>
    <Count n={count} />
  </Link>
);

const SearchBox = () => {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = pathname === '/products' ? params.get('q') || '' : '';

  const submit = (e) => {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get('q').trim();
    navigate(q ? productsUrl({ q }) : '/products');
  };

  return (
    <form role="search" onSubmit={submit} className="flex flex-1 min-w-0">
      <input key={current} name="q" type="search" defaultValue={current} aria-label="Cari barang" placeholder="Cari buku, kalkulator, kipas..."
        className="input rounded-r-none border-r-0 min-w-0" />
      <button className="btn-primary rounded-l-none px-4" aria-label="Cari">
        <i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
      </button>
    </form>
  );
};

const AccountMenu = () => {
  const { currentUser, logout } = useApp();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const close = () => setOpen(false);
  const items = [
    ['/profile', 'fa-user', 'Profil'],
    ['/orders', 'fa-receipt', 'Pesanan saya'],
    ['/favorites', 'fa-heart', 'Favorit'],
    ['/seller', 'fa-store', 'Toko saya'],
    ...(currentUser.role === 'admin' ? [['/kurir', 'fa-motorcycle', 'Kurir'], ['/admin', 'fa-shield-halved', 'Dashboard admin']] : []),
  ];

  return (
    <div className="relative hidden md:block"
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}
      onKeyDown={e => { if (e.key === 'Escape') close(); }}>
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label="Menu akun" className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-black/5">
        <Avatar user={currentUser} />
      </button>
      {open && (
        <div className="absolute right-0 top-12 w-60 card shadow-lg py-2 z-50">
          <div className="px-4 pb-2 mb-1 border-b border-line">
            <p className="font-semibold text-sm truncate">{currentUser.name}</p>
            <p className="text-xs text-muted truncate">{currentUser.email}</p>
          </div>
          {items.map(([to, icon, label]) => (
            <Link key={to} to={to} onClick={close} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-bg-custom">
              <i className={`fa-solid ${icon} w-4 text-center text-primary`} aria-hidden="true"></i>{label}
            </Link>
          ))}
          <button onClick={() => { close(); logout(); navigate('/'); }} className="w-full flex items-center gap-3 px-4 py-2.5 mt-1 border-t border-line text-sm text-red-700 hover:bg-red-50">
            <i className="fa-solid fa-arrow-right-from-bracket w-4 text-center" aria-hidden="true"></i>Keluar
          </button>
        </div>
      )}
    </div>
  );
};

const Navbar = () => {
  const { currentUser, authReady, cart, counts } = useApp();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const activeCategory = pathname === '/products' ? params.get('category') : null;

  const tabs = [
    ['/', 'fa-house', 'Beranda'],
    ['/products', 'fa-table-cells-large', 'Jelajah'],
    ['/jual', 'fa-circle-plus', 'Jual'],
    ['/chat', 'fa-comment-dots', 'Chat', counts.messages],
    ['/profile', 'fa-user', 'Akun'],
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-line">
        <div className="container-page flex items-center gap-2 md:gap-5 h-16">
          <Logo />
          <SearchBox />
          {currentUser ? (
            <nav aria-label="Akun" className="flex items-center shrink-0 -mr-2">
              <IconLink to="/chat" icon="fa-comment-dots" label="Chat" count={counts.messages} className="hidden md:inline-flex" />
              <IconLink to="/notifications" icon="fa-bell" label="Notifikasi" count={counts.notifications} />
              <IconLink to="/cart" icon="fa-cart-shopping" label="Keranjang" count={cart.length} />
              <Link to="/jual" className="btn-gold hidden lg:inline-flex mx-2">Jual barang</Link>
              <AccountMenu />
            </nav>
          ) : authReady && (
            <div className="flex gap-2 shrink-0">
              <Link to="/login" className="btn-outline px-4">Masuk</Link>
              <Link to="/register" className="btn-primary px-4 hidden md:inline-flex">Daftar</Link>
            </div>
          )}
        </div>
        <nav aria-label="Kategori" className="hidden md:block border-t border-line">
          <div className="container-page flex gap-6 overflow-x-auto">
            {CATEGORIES.map(c => (
              <Link key={c.name} to={productsUrl({ category: c.name })} aria-current={activeCategory === c.name ? 'page' : undefined}
                className={`py-2.5 text-sm whitespace-nowrap border-b-2 ${activeCategory === c.name ? 'border-primary text-primary font-semibold' : 'border-transparent text-muted hover:text-ink'}`}>
                {c.name}
              </Link>
            ))}
          </div>
        </nav>
      </header>

      <nav aria-label="Menu utama" className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-line grid grid-cols-5" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {tabs.map(([to, icon, label, count]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) =>
            `relative flex flex-col items-center gap-1 py-2.5 text-xs font-medium ${isActive ? 'text-primary font-semibold' : 'text-muted'}`}>
            <span className="relative">
              <i className={`fa-solid ${icon} text-lg`} aria-hidden="true"></i>
              {count > 0 && <span className="absolute -top-1 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-red-700 text-white text-[10px] font-bold flex items-center justify-center">{count}</span>}
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  );
};

export default Navbar;
