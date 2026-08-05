import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import twintower from '../assets/twintower.jpg';

const Footer = () => {
  const location = useLocation();

  if (['/login', '/register'].includes(location.pathname)) return null;

  return (
    <footer className="relative bg-ink overflow-hidden pt-16 md:pt-20 pb-24 md:pb-8 px-5 md:px-8 font-sans">
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
        <img src={twintower} alt="" className="w-full h-full object-cover" />
      </div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/8 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/3 pointer-events-none animate-float"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-accent/5 rounded-full blur-[100px] translate-y-1/3 -translate-x-1/4 pointer-events-none animate-float" style={{ animationDelay: '2s' }}></div>

      <div className="relative max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12 pb-8 md:pb-12 border-b border-white/8">

          <div className="col-span-2 md:col-span-1 space-y-3 md:space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center font-extrabold text-xs md:text-sm text-ink shadow-sm"
                style={{ background: 'linear-gradient(135deg, #FFD600, #FFC107)' }}>
                V<span className="text-ink">S</span>
              </div>
              <div>
                <h3 className="font-extrabold text-white text-sm md:text-base tracking-tight">Veteran Store</h3>
                <p className="text-[8px] md:text-[9px] font-bold text-accent uppercase tracking-[0.15em]">Thrift Market UPN</p>
              </div>
            </div>
            <p className="text-xs md:text-sm text-white/35 leading-relaxed max-w-xs">
              Marketplace Thrift khusus Mahasiswa UPN Veteran Jawa Timur. Belanja hemat, jual mudah, sesama mahasiswa.
            </p>
            <div className="flex gap-2 pt-1">
              {[
                { icon: 'fa-brands fa-instagram', hover: 'hover:from-pink-500 hover:to-purple-500' },
                { icon: 'fa-brands fa-whatsapp', hover: 'hover:from-green-500 hover:to-green-600' },
                { icon: 'fa-brands fa-tiktok', hover: 'hover:from-gray-800 hover:to-black' },
              ].map((social, i) => (
                <a key={i} href="#" className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/8 flex items-center justify-center text-white/35 hover:text-accent transition-all duration-300 text-xs hover:scale-110 hover:border-accent/30 hover:shadow-glow-yellow">
                  <i className={social.icon}></i>
                </a>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] md:text-xs font-extrabold text-accent uppercase tracking-[0.1em]">Kategori</h4>
            <ul className="space-y-2">
              {[
                { label: 'Elektronik', cat: 'Elektronik' },
                { label: 'Fashion', cat: 'Fashion' },
                { label: 'Buku & Modul', cat: 'Buku & Alat Tulis' },
                { label: 'Alat Kuliah', cat: 'Alat Kuliah' },
              ].map(item => (
                <li key={item.cat}>
                  <Link to={`/products?cat=${item.cat}`} className="text-xs md:text-sm text-white/35 hover:text-white transition-colors duration-300 font-medium hover:translate-x-1 inline-block">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] md:text-xs font-extrabold text-accent uppercase tracking-[0.1em]">Layanan</h4>
            <ul className="space-y-2">
              <li><a href="#" className="text-xs md:text-sm text-white/35 hover:text-white transition-colors duration-300 font-medium">Pertanyaan Umum</a></li>
              <li><Link to="/jual" className="text-xs md:text-sm text-white/35 hover:text-white transition-colors duration-300 font-medium">Mulai Berjualan</Link></li>
              <li><Link to="/chat" className="text-xs md:text-sm text-white/35 hover:text-white transition-colors duration-300 font-medium">Hubungi Kami</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] md:text-xs font-extrabold text-accent uppercase tracking-[0.1em]">Keunggulan</h4>
            <div className="grid gap-3 text-xs md:text-sm">
              {[
                { icon: 'fa-check-circle', title: 'Aman', desc: 'Verifikasi Mahasiswa' },
                { icon: 'fa-map-pin', title: 'Mudah', desc: 'COD area kampus' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <i className={`fa-solid ${item.icon} text-accent text-[9px] md:text-xs`}></i>
                  </div>
                  <div>
                    <p className="font-bold text-white text-[11px] md:text-xs">{item.title}</p>
                    <p className="text-[9px] md:text-[10px] text-white/25">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 md:pt-8 flex flex-col md:flex-row justify-between items-center gap-3 md:gap-4">
          <p className="text-[10px] md:text-xs text-white/25 font-medium">© 2026 Veteran Store — Khusus Mahasiswa UPN Jatim.</p>
          <div className="flex items-center gap-2 px-4 py-2 md:px-5 md:py-2.5 border border-white/8 text-white rounded-xl text-[10px] md:text-xs font-semibold transition-all hover:border-accent/20 hover:bg-white/5"
            style={{ background: 'rgba(255,255,255,0.03)' }}>
            <span className="animate-wiggle inline-block">🎓</span> Hijau semangat, Veteran Store pilihan mahasiswa UPN!
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
