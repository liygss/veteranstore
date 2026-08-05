import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import ProductCard from './ProductCard';
import twintower from '../assets/twintower.jpg';
import upnLogo from '../assets/upn-logo.jpg';

const useFadeIn = (threshold = 0.1) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.unobserve(el); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
};

const Home = () => {
  const { products, addToCart, currentUser, showToast } = useApp();
  const navigate = useNavigate();
  const featured = products.filter(p => p.status === 'active').slice(0, 8);

  const [currentSlide, setCurrentSlide] = useState(0);
  const heroImages = [
    twintower,
    'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1200&auto=format&fit=crop',
  ];
  const [imgError, setImgError] = useState({});
  const handleImgErr = (i) => setImgError(prev => ({ ...prev, [i]: true }));

  useEffect(() => {
    const timer = setInterval(() => setCurrentSlide(prev => (prev + 1) % heroImages.length), 5000);
    return () => clearInterval(timer);
  }, []);

  const [lightboxImg, setLightboxImg] = useState(null);

  const galleryImages = [
    { src: twintower, label: 'Gedung Kembar UPN', span: 'large' },
    { src: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=600&auto=format&fit=crop', label: 'Suasana Kampus' },
    { src: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&auto=format&fit=crop', label: 'Thrift Shopping' },
    { src: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&auto=format&fit=crop', label: 'Fashion Thrift', span: 'wide' },
    { src: 'https://images.unsplash.com/photo-1491841550275-593c12e65ddf?w=600&auto=format&fit=crop', label: 'Koleksi Vintage' },
  ];

  const categories = [
    { name: 'Aksesoris & Gadget', emoji: '\u{1F4F1}', photo: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400&auto=format&fit=crop' },
    { name: 'Buku & Alat Tulis', emoji: '\u{1F4DA}', photo: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&auto=format&fit=crop' },
    { name: 'Elektronik', emoji: '\u{1F4BB}', photo: 'https://images.unsplash.com/photo-1468495244123-6c6c332eeece?w=400&auto=format&fit=crop' },
    { name: 'Fashion', emoji: '\u{1F455}', photo: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=400&auto=format&fit=crop' },
    { name: 'Alat Kuliah', emoji: '\u{270F}\uFE0F', photo: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=400&auto=format&fit=crop' },
    { name: 'Perabot Kos', emoji: '\u{1F6CF}\uFE0F', photo: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&auto=format&fit=crop' },
  ];

  const handleSellClick = () => {
    if (currentUser) { navigate('/jual'); }
    else { showToast('Silakan login untuk mulai menjual.'); navigate('/login'); }
  };

  const [heroRef, heroVisible] = useFadeIn(0.1);
  const [statsRef, statsVisible] = useFadeIn(0.1);
  const [galleryRef, galleryVisible] = useFadeIn(0.05);
  const [kategoriRef, kategoriVisible] = useFadeIn(0.1);
  const [caraKerjaRef, caraKerjaVisible] = useFadeIn(0.1);
  const [produkRef, produkVisible] = useFadeIn(0.1);
  const [ctaRef, ctaVisible] = useFadeIn(0.1);

  const fadeClass = (visible) =>
    `transition-all duration-700 ease-out ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`;

  const stats = [
    { label: 'Produk Tersedia', value: products.filter(p => p.status === 'active').length || '150+', icon: 'fa-box', color: 'stat-green' },
    { label: 'Mahasiswa Aktif', value: '200+', icon: 'fa-users', color: 'stat-blue' },
    { label: 'Transaksi Sukses', value: '500+', icon: 'fa-handshake', color: 'stat-yellow' },
    { label: 'Rating Penjual', value: '4.9', icon: 'fa-star', color: 'stat-purple' },
  ];

  return (
    <div className="min-h-screen bg-[#FAFBFA] font-sans overflow-x-hidden">

      {/* ═══ HERO ═══ */}
      <section ref={heroRef} className={`relative min-h-[85vh] md:min-h-[90vh] flex items-center overflow-hidden ${fadeClass(heroVisible)}`}>
        {heroImages.map((img, i) => (
          <div key={i}
            className="absolute inset-0 parallax-hero transition-opacity duration-1000"
            style={{ backgroundImage: `url(${img})`, opacity: currentSlide === i ? 1 : 0, zIndex: currentSlide === i ? 0 : -1 }}
          />
        ))}
        <div className="absolute inset-0 z-[1]" style={{ background: 'linear-gradient(135deg, rgba(22,33,15,0.93) 0%, rgba(45,74,26,0.8) 40%, rgba(72,108,38,0.5) 100%)' }}></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#16210F]/60 to-transparent z-[1]"></div>

        {/* Floating particles */}
        <div className="absolute top-20 right-10 w-72 h-72 bg-[#FFD600]/8 rounded-full blur-[100px] z-[1] pointer-events-none animate-float"></div>
        <div className="absolute bottom-20 left-10 w-60 h-60 bg-[#486C26]/10 rounded-full blur-[80px] z-[1] pointer-events-none animate-float" style={{ animationDelay: '1.5s' }}></div>
        <div className="absolute top-1/3 left-1/2 w-40 h-40 bg-[#FFD600]/4 rounded-full blur-[60px] z-[1] pointer-events-none animate-float" style={{ animationDelay: '0.8s' }}></div>

        {/* Decorative dots */}
        <div className="absolute top-32 left-8 w-2 h-2 rounded-full bg-[#FFD600]/20 animate-float" style={{ animationDelay: '0.5s' }}></div>
        <div className="absolute top-48 right-20 w-1.5 h-1.5 rounded-full bg-white/15 animate-float" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-32 left-1/3 w-1 h-1 rounded-full bg-[#FFD600]/25 animate-float" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 right-1/3 w-2.5 h-2.5 rounded-full bg-[#486C26]/15 animate-float" style={{ animationDelay: '1.2s' }}></div>

        <div className="relative z-[2] w-full max-w-6xl mx-auto px-5 sm:px-8 lg:px-8 py-20">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">

            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 backdrop-blur-sm border border-white/15 rounded-full px-4 py-1.5 mb-6 animate-fade-up" style={{ animationDelay: '0.1s', animationFillMode: 'both', background: 'rgba(255,255,255,0.08)' }}>
                <span className="w-2 h-2 rounded-full bg-[#FFD600] animate-glow-pulse"></span>
                <span className="text-[10px] md:text-xs font-semibold text-white/90 tracking-wider">U P N &nbsp; V E T E R A N &nbsp; J A W A &nbsp; T I M U R</span>
              </div>

              <h1 className="text-[2rem] sm:text-[2.5rem] md:text-[3.25rem] lg:text-[3.75rem] font-extrabold text-white leading-[1.08] mb-6 tracking-tight animate-fade-up" style={{ animationDelay: '0.2s', animationFillMode: 'both' }}>
                Temukan{' '}
                <span className="relative inline-block">
                  <span className="relative z-10" style={{ background: 'linear-gradient(135deg, #FFD600, #FFC107, #FFD600)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Barang Bekas</span>
                  <span className="absolute -bottom-0.5 left-0 w-full h-3 md:h-4 rounded-sm -z-10" style={{ background: 'linear-gradient(90deg, rgba(255,214,0,0.25), rgba(72,108,38,0.15))' }}></span>
                </span>
                <br className="hidden sm:block" />
                Berkualitas{' '}
                <span style={{ background: 'linear-gradient(135deg, #FFD600, #486C26)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>di Veteran Store!</span>
              </h1>

              <p className="text-white/55 text-sm sm:text-base md:text-lg max-w-lg mx-auto lg:mx-0 mb-8 leading-relaxed animate-fade-up" style={{ animationDelay: '0.3s', animationFillMode: 'both' }}>
                Marketplace tepercaya khusus mahasiswa UPN. Jual beli buku, gadget, pakaian, hingga perlengkapan kos dengan mudah dan elegan!
              </p>

              <div className="flex flex-wrap gap-3 justify-center lg:justify-start mb-8 animate-fade-up" style={{ animationDelay: '0.4s', animationFillMode: 'both' }}>
                <button onClick={() => navigate('/products')}
                  className="text-[#16210F] px-8 py-3.5 md:px-10 md:py-4 rounded-full font-bold text-sm md:text-base transition-all duration-300 inline-flex items-center gap-2.5 active:scale-95 group"
                  style={{ background: 'linear-gradient(135deg, #FFD600, #FFC107)', boxShadow: '0 8px 30px -5px rgba(255,214,0,0.4), 0 0 40px rgba(255,214,0,0.1)' }}
                  onMouseEnter={e => e.currentTarget.style.boxShadow = '0 14px 40px -5px rgba(255,214,0,0.5), 0 0 60px rgba(255,214,0,0.2)'}
                  onMouseLeave={e => e.currentTarget.style.boxShadow = '0 8px 30px -5px rgba(255,214,0,0.4), 0 0 40px rgba(255,214,0,0.1)'}>
                  <i className="fa-solid fa-magnifying-glass text-xs"></i> Mulai Jelajah{' '}
                  <i className="fa-solid fa-arrow-right text-xs group-hover:translate-x-1 transition-transform"></i>
                </button>
                <button onClick={handleSellClick}
                  className="text-white border-2 border-white/20 px-8 py-3.5 md:px-10 md:py-4 rounded-full font-bold text-sm md:text-base hover:border-white/40 hover:shadow-lg transition-all duration-300 inline-flex items-center gap-2.5 active:scale-95 backdrop-blur-sm"
                  style={{ background: 'rgba(255,255,255,0.1)' }}>
                  <i className="fa-solid fa-plus text-[#FFD600]"></i> Jual Barang
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs md:text-sm text-white/45 font-medium animate-fade-up" style={{ animationDelay: '0.5s', animationFillMode: 'both' }}>
                <span className="flex items-center gap-1.5 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10 hover:border-[#FFD600]/30 transition-all hover:bg-white/5" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <i className="fa-solid fa-check-circle text-[#FFD600]"></i> Terverifikasi
                </span>
                <span className="flex items-center gap-1.5 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10 hover:border-[#FFD600]/30 transition-all hover:bg-white/5" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <i className="fa-solid fa-user-graduate text-[#FFD600]"></i> Mahasiswa Only
                </span>
                <span className="flex items-center gap-1.5 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10 hover:border-[#FFD600]/30 transition-all hover:bg-white/5" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <i className="fa-solid fa-shield-halved text-[#FFD600]"></i> Aman & Trusted
                </span>
              </div>
            </div>

            <div className="hidden lg:flex justify-end animate-fade-up" style={{ animationDelay: '0.3s', animationFillMode: 'both' }}>
              <div className="relative group">
                <div className="absolute -inset-6 rounded-[3rem] blur-[20px] opacity-0 group-hover:opacity-100 transition-all duration-700" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.12), rgba(255,214,0,0.08))' }}></div>
                <div className="relative w-full max-w-[480px] aspect-[4/3] rounded-[2rem] overflow-hidden shadow-2xl gradient-border">
                  {heroImages.map((img, i) => (
                    <img key={i} src={img} alt="Veteran Store"
                      className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ${currentSlide === i ? 'opacity-100 scale-100' : 'opacity-0 scale-105'}`}
                      onError={() => handleImgErr(i)}
                    />
                  ))}
                  <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-transparent pointer-events-none"></div>

                  {heroImages.every((_, i) => imgError[i]) && (
                    <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #1F3A12, #16210F)' }}>
                      <div className="text-center">
                        <div className="w-20 h-20 mx-auto mb-3 rounded-2xl bg-white/10 flex items-center justify-center animate-glow-pulse">
                          <span className="text-3xl font-extrabold text-white">V<span className="text-[#FFD600]">S</span></span>
                        </div>
                        <p className="text-white/50 text-sm font-medium">Veteran Store</p>
                      </div>
                    </div>
                  )}

                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
                    {heroImages.map((_, i) => (
                      <button key={i} onClick={() => setCurrentSlide(i)}
                        className={`transition-all duration-500 rounded-full ${currentSlide === i ? 'w-8 h-2 shadow-lg' : 'w-2 h-2 bg-white/35 hover:bg-white/60'}`}
                        style={currentSlide === i ? { background: 'linear-gradient(90deg, #FFD600, #486C26)' } : {}}
                      />
                    ))}
                  </div>
                  <div className="absolute top-3 right-3 backdrop-blur-sm text-white text-[9px] font-bold px-3 py-1 rounded-full z-20" style={{ background: 'rgba(0,0,0,0.35)' }}>
                    {String(currentSlide + 1).padStart(2, '0')}/{String(heroImages.length).padStart(2, '0')}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[2] animate-bounce">
          <div className="w-6 h-10 border-2 border-white/25 rounded-full flex justify-center pt-2">
            <div className="w-1.5 h-3 bg-white/40 rounded-full animate-pulse"></div>
          </div>
        </div>
      </section>

      {/* ═══ STATS ═══ */}
      <section ref={statsRef} className={`py-12 md:py-16 -mt-8 relative z-10 ${fadeClass(statsVisible)}`}>
        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {stats.map((stat, i) => (
              <div key={i}
                className={`${stat.color} backdrop-blur-xl rounded-2xl p-4 md:p-5 text-center animate-fade-up transition-all duration-300 hover:-translate-y-1`}
                style={{ animationDelay: `${i * 0.1}s`, animationFillMode: 'both' }}>
                <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center mx-auto mb-2.5 shadow-sm">
                  <i className={`fa-solid ${stat.icon} text-primary text-sm`}></i>
                </div>
                <p className="text-xl md:text-2xl font-extrabold text-ink">{stat.value}</p>
                <p className="text-[10px] md:text-xs text-gray-500 mt-0.5 font-semibold">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ PHOTO GALLERY ═══ */}
      <section ref={galleryRef} className={`py-16 md:py-24 lg:py-28 ${fadeClass(galleryVisible)}`}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-10 md:mb-14">
            <span className="inline-block text-[10px] md:text-xs font-bold text-primary uppercase tracking-[0.25em] px-4 py-1.5 rounded-full mb-3" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.08), rgba(255,214,0,0.05))' }}>Galeri</span>
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-ink tracking-tight">Suasana Veteran Store</h2>
            <p className="text-gray-400 mt-2 max-w-lg mx-auto text-sm md:text-base">Momen-momen kegiatan jual beli dan suasana kampus UPN</p>
          </div>

          <div className="gallery-grid">
            {galleryImages.map((img, i) => (
              <div key={i}
                className={`gallery-item animate-fade-up`}
                style={{ animationDelay: `${0.1 + i * 0.1}s`, animationFillMode: 'both' }}
                onClick={() => setLightboxImg(img.src)}
              >
                <img src={img.src} alt={img.label} loading="lazy" />
                <div className="gallery-overlay">
                  <div>
                    <p className="text-white font-bold text-sm drop-shadow-md">{img.label}</p>
                    <p className="text-white/50 text-[10px] font-medium mt-0.5">Klik untuk memperbesar</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {lightboxImg && (
        <div className="lightbox-backdrop" onClick={() => setLightboxImg(null)}>
          <button onClick={() => setLightboxImg(null)} className="absolute top-6 right-6 w-10 h-10 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-all hover:rotate-90">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
          <img src={lightboxImg} alt="Gallery" />
        </div>
      )}

      {/* ═══ KATEGORI ═══ */}
      <section ref={kategoriRef} className={`bg-white py-16 md:py-24 lg:py-28 ${fadeClass(kategoriVisible)}`}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-10 md:mb-14">
            <span className="inline-block text-[10px] md:text-xs font-bold text-primary uppercase tracking-[0.25em] px-4 py-1.5 rounded-full mb-3" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.08), rgba(255,214,0,0.05))' }}>Kategori</span>
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-ink tracking-tight">Cari berdasarkan kategori</h2>
            <p className="text-gray-400 mt-2 max-w-lg mx-auto text-sm md:text-base">Temukan barang bekas favoritmu dari berbagai kategori</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-5">
            {categories.map((cat, idx) => (
              <button key={cat.name} onClick={() => navigate(`/products?cat=${cat.name}`)}
                className="cat-photo-card group animate-fade-up"
                style={{ animationDelay: `${0.1 + idx * 0.06}s`, animationFillMode: 'both' }}>
                <img src={cat.photo} alt={cat.name} loading="lazy" />
                <div className="cat-overlay"></div>
                <div className="cat-content">
                  <span className="text-3xl md:text-4xl lg:text-5xl block mb-2 group-hover:scale-125 group-hover:-rotate-6 transition-all duration-300 drop-shadow-lg">{cat.emoji}</span>
                  <span className="text-xs md:text-sm lg:text-base font-bold text-white drop-shadow-md">{cat.name}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ CARA KERJA ═══ */}
      <section ref={caraKerjaRef} className={`py-16 md:py-24 lg:py-28 ${fadeClass(caraKerjaVisible)}`}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-10 md:mb-14">
            <span className="inline-block text-[10px] md:text-xs font-bold text-primary uppercase tracking-[0.25em] px-4 py-1.5 rounded-full mb-3" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.08), rgba(255,214,0,0.05))' }}>Cara Kerja</span>
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-ink tracking-tight">Mudahnya Jual Beli</h2>
            <p className="text-gray-400 mt-2 max-w-lg mx-auto text-sm md:text-base">3 langkah simpel buat mulai jualan atau belanja thrift di lingkungan UPN!</p>
          </div>
          <div className="grid md:grid-cols-3 gap-5 md:gap-6">
            {[
              { n: 1, icon: 'fa-user-plus', title: 'Daftar Akun', desc: 'Registrasi pakai email UPN atau Google. Verifikasi cepat, langsung bisa dipakai!', photo: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=400&auto=format&fit=crop' },
              { n: 2, icon: 'fa-camera', title: 'Upload atau Jelajah', desc: 'Jual barang dengan foto menarik, atau cari barang bekas berkualitas dari teman mahasiswa.', photo: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400&auto=format&fit=crop' },
              { n: 3, icon: 'fa-handshake', title: 'Transaksi & COD', desc: 'Sepakat harga, ketemuan di area kampus, selesai! Hemat, aman, dan gampang.', photo: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=400&auto=format&fit=crop' },
            ].map((step, i) => (
              <div key={i} className="relative bg-white rounded-3xl overflow-hidden border border-gray-100/80 hover:-translate-y-1.5 transition-all duration-300 group animate-fade-up"
                style={{ animationDelay: `${0.1 + i * 0.12}s`, animationFillMode: 'both', boxShadow: '0 2px 12px rgba(22,33,15,0.05)' }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = '0 20px 50px -12px rgba(22,33,15,0.15), 0 0 30px rgba(72,108,38,0.08)'}
                onMouseLeave={e => e.currentTarget.style.boxShadow = '0 2px 12px rgba(22,33,15,0.05)'}>
                <div className="relative h-44 md:h-52 overflow-hidden">
                  <img src={step.photo} alt={step.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" loading="lazy" />
                  <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(22,33,15,0.85) 0%, transparent 100%)' }}></div>
                  <div className="absolute -top-3 -left-3 w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center text-ink font-extrabold text-sm md:text-base shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 z-10"
                    style={{ background: 'linear-gradient(135deg, #FFD600, #FFC107)' }}>
                    {step.n}
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 z-10">
                    <h3 className="text-lg md:text-xl font-extrabold text-white drop-shadow-md">{step.title}</h3>
                  </div>
                </div>
                <div className="p-5 md:p-6">
                  <div className="w-10 h-10 rounded-xl bg-primary-light flex items-center justify-center text-primary text-sm mb-3 group-hover:text-white group-hover:shadow-md transition-all duration-300"
                    style={{ '--tw-gradient': 'linear-gradient(135deg, #486C26, #2F4A1A)' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'linear-gradient(135deg, #486C26, #2F4A1A)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.classList.add('bg-primary-light'); }}>
                    <i className={`fa-solid ${step.icon}`}></i>
                  </div>
                  <p className="text-gray-500 leading-relaxed text-sm">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ PRODUK TERBARU ═══ */}
      <section ref={produkRef} className={`bg-white py-16 md:py-24 lg:py-28 ${fadeClass(produkVisible)}`}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="flex items-end justify-between mb-10 md:mb-14">
            <div>
              <span className="inline-block text-[10px] md:text-xs font-bold text-primary uppercase tracking-[0.25em] px-4 py-1.5 rounded-full mb-3" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.08), rgba(255,214,0,0.05))' }}>Penawaran</span>
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-ink tracking-tight">Barang Terbaru</h2>
            </div>
            <Link to="/products" className="hidden sm:flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-primary transition-colors group">
              Lihat Semua{' '}
              <span className="w-8 h-8 rounded-full bg-gray-50 group-hover:text-white flex items-center justify-center transition-all duration-300 group-hover:shadow-md"
                style={{ '--tw-gradient': 'linear-gradient(135deg, #486C26, #2F4A1A)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'linear-gradient(135deg, #486C26, #2F4A1A)'}
                onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.classList.add('bg-gray-50'); }}>
                <i className="fa-solid fa-arrow-right text-xs"></i>
              </span>
            </Link>
          </div>

          {featured.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
              {featured.map((product) => (
                <div key={product.id}>
                  <ProductCard product={product} onAdd={addToCart} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 md:py-24 bg-[#FAFBFA] rounded-3xl border border-gray-50">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center mb-4 md:mb-6 mx-auto animate-float" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.08), rgba(255,214,0,0.05))' }}>
                <i className="fa-solid fa-box-open text-2xl md:text-3xl text-primary/25"></i>
              </div>
              <h3 className="font-extrabold text-ink text-lg md:text-xl mb-1">Belum ada barang</h3>
              <p className="text-gray-500 mb-6 max-w-xs mx-auto text-sm">Jadilah yang pertama jual barang di Veteran Store!</p>
              <button onClick={handleSellClick}
                className="text-white px-6 py-3 md:px-8 md:py-3.5 rounded-full font-bold text-sm md:text-base transition-all shadow-md hover:shadow-xl active:scale-95"
                style={{ background: 'linear-gradient(135deg, #486C26, #2F4A1A)' }}>
                <i className="fa-solid fa-plus mr-2"></i> Jual Sekarang
              </button>
            </div>
          )}

          <div className="sm:hidden text-center mt-6">
            <Link to="/products" className="inline-flex items-center gap-2 text-xs font-bold text-primary bg-white border border-primary/20 px-5 py-3 rounded-full hover:text-white transition-all active:scale-95 hover:shadow-md"
              onMouseEnter={e => e.currentTarget.style.background = 'linear-gradient(135deg, #486C26, #2F4A1A)'}
              onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.classList.add('bg-white'); }}>
              Lihat Semua Barang <i className="fa-solid fa-arrow-right text-xs"></i>
            </Link>
          </div>
        </div>
      </section>

      {/* ═══ CTA ═══ */}
      <section ref={ctaRef} className={`relative overflow-hidden ${fadeClass(ctaVisible)}`}>
        <div className="absolute inset-0 parallax-section" style={{ backgroundImage: `url(${upnLogo})` }}></div>

        <div className="relative z-10 py-16 md:py-24 lg:py-28">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="relative rounded-3xl overflow-hidden p-8 md:p-14 lg:p-20 border border-white/10 animated-gradient-bg" style={{ boxShadow: '0 20px 60px -20px rgba(0,0,0,0.4)' }}>
              <div className="absolute top-0 right-0 w-80 h-80 bg-[#FFD600]/8 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
              <div className="absolute bottom-0 left-0 w-60 h-60 border border-white/10 rounded-full translate-y-1/3 -translate-x-1/4 pointer-events-none"></div>
              <div className="absolute top-1/2 left-1/2 w-40 h-40 bg-[#FFD600]/5 rounded-full blur-[50px] -translate-x-1/2 -translate-y-1/2 pointer-events-none animate-float"></div>

              <div className="relative flex flex-col md:flex-row items-center justify-between gap-6 md:gap-10">
                <div className="text-center md:text-left">
                  <h3 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-white mb-2 tracking-tight">
                    Siap mulai jualan? <span className="inline-block animate-wiggle">🚀</span>
                  </h3>
                  <p className="text-white/65 max-w-md mx-auto md:mx-0 text-sm md:text-base lg:text-lg leading-relaxed">
                    Gabung jadi seller dan raih cuan dari barang bekas yang masih layak pakai. Gratis & mudah!
                  </p>
                  <div className="flex items-center gap-4 mt-4 justify-center md:justify-start">
                    <div className="flex -space-x-2">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FFD600] to-[#FFC107] flex items-center justify-center text-[10px] font-bold text-ink border-2 border-[#1A2E0F] shadow-sm">R</div>
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-[10px] font-bold text-white border-2 border-[#1A2E0F] shadow-sm">F</div>
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-400 to-pink-600 flex items-center justify-center text-[10px] font-bold text-white border-2 border-[#1A2E0F] shadow-sm">A</div>
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-[10px] font-bold text-white border-2 border-[#1A2E0F] shadow-sm">+</div>
                    </div>
                    <span className="text-white/45 text-xs">Sudah 200+ seller bergabung</span>
                  </div>
                </div>
                <button onClick={handleSellClick}
                  className="flex-shrink-0 text-ink px-8 py-3.5 md:px-10 md:py-4 lg:px-14 lg:py-5 rounded-full font-extrabold text-sm md:text-base lg:text-lg transition-all duration-300 inline-flex items-center gap-2.5 active:scale-95 group"
                  style={{ background: 'linear-gradient(135deg, #FFD600, #FFC107)', boxShadow: '0 10px 35px -5px rgba(255,214,0,0.4)' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 16px 45px -5px rgba(255,214,0,0.5), 0 0 40px rgba(255,214,0,0.2)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 10px 35px -5px rgba(255,214,0,0.4)'; }}>
                  <i className="fa-solid fa-store group-hover:scale-110 transition-transform"></i> Jual Sekarang
                  <i className="fa-solid fa-arrow-right text-xs opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Home;
