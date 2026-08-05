import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { register, loginWithGoogle, showToast } = useApp();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      showToast('Konfirmasi password tidak cocok.');
      return;
    }
    if (formData.password.length < 6) {
      showToast('Password minimal 6 karakter.');
      return;
    }
    setLoading(true);

    const result = await register(formData.name, formData.email, formData.password);
    if (result && result.success) {
      navigate('/');
    } else {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    const result = await loginWithGoogle();
    if (result && !result.success) {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex font-sans">
      {/* LEFT — Brand Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center p-16" style={{ background: 'linear-gradient(135deg, #1F3A12 0%, #16210F 40%, #2D4A1A 70%, #486C26 100%)' }}>
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-accent/6 rounded-full blur-3xl animate-float"></div>
        <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-primary/12 rounded-full blur-3xl animate-float" style={{ animationDelay: '1.5s' }}></div>
        <div className="absolute top-1/4 right-1/4 w-48 h-48 bg-[#FFD600]/5 rounded-full blur-[60px] animate-float" style={{ animationDelay: '0.8s' }}></div>

        <div className="relative z-10 text-center max-w-lg">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 mb-8 animate-glow-pulse">
            <span className="text-4xl font-extrabold text-white">
              V<span className="text-accent">S</span>
            </span>
          </div>
          <h2 className="text-4xl font-extrabold text-white mb-4 tracking-tight">
            Bergabung dengan Veteran Store
          </h2>
          <p className="text-white/55 text-lg leading-relaxed">
            Buat akun dan mulai jual beli barang bekas berkualitas sesama mahasiswa UPN.
          </p>

          <div className="mt-12 space-y-4 text-left max-w-sm mx-auto">
            {[
              { icon: 'fa-user-plus', text: 'Daftar gratis, langsung bisa jual' },
              { icon: 'fa-comments', text: 'Chat langsung dengan penjual' },
              { icon: 'fa-star', text: 'Ribuan barang murah menanti' },
            ].map((feat, i) => (
              <div key={i} className="flex items-center gap-4 text-white/60">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 hover:bg-white/15 transition-all">
                  <i className={`fa-solid ${feat.icon} text-sm text-accent`}></i>
                </div>
                <span className="text-sm font-medium">{feat.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT — Register Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 md:px-12 py-16 bg-bg-custom">
        <div className="w-full max-w-md animate-fade-up">
          <div className="lg:hidden flex justify-center mb-8">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-md animate-glow-pulse"
              style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)' }}>
              <span className="text-2xl font-extrabold text-white">
                V<span className="text-accent">S</span>
              </span>
            </div>
          </div>

          <div className="text-center lg:text-left mb-8">
            <h1 className="text-3xl font-extrabold text-ink mb-2 tracking-tight">
              Daftar
            </h1>
            <p className="text-gray-500 text-sm font-medium">
              Sudah punya akun?{' '}
              <Link to="/login" className="text-primary font-bold hover:underline">
                Masuk di sini
              </Link>
            </p>
          </div>

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white border border-gray-200/80 rounded-2xl py-3.5 px-5 font-bold text-gray-700 text-sm hover:border-gray-300 hover:shadow-md transition-all duration-300 mb-6 disabled:opacity-50"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Lanjutkan dengan Google
          </button>

          <div className="divider-label mb-6">
            <span>atau email</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                name="name"
                placeholder="Masukkan nama kamu"
                value={formData.name}
                onChange={handleChange}
                className="input-field-alt"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-1.5">
                Email
              </label>
              <input
                type="email"
                name="email"
                placeholder="contoh@student.upnjatim.ac.id"
                value={formData.email}
                onChange={handleChange}
                className="input-field-alt"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Minimal 6 karakter"
                  value={formData.password}
                  onChange={handleChange}
                  className="input-field-alt pr-12"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary transition-colors"
                >
                  <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-1.5">
                Konfirmasi Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                placeholder="Ulangi password"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="input-field-alt"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full text-white py-3.5 rounded-2xl font-bold text-sm transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)', boxShadow: '0 8px 25px -5px rgba(22,33,15,0.5)' }}
              onMouseEnter={e => { if (!loading) { e.currentTarget.style.background = 'linear-gradient(135deg, #486C26, #2F4A1A)'; e.currentTarget.style.boxShadow = '0 12px 35px -5px rgba(72,108,38,0.5), 0 0 20px rgba(255,214,0,0.1)'; }}}
              onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg, #16210F, #2D4A1A)'; e.currentTarget.style.boxShadow = '0 8px 25px -5px rgba(22,33,15,0.5)'; }}>
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  Memproses...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-user-plus"></i>
                  Daftar
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <Link to="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-gray-600 text-sm font-medium transition-colors hover:gap-3">
              <i className="fa-solid fa-arrow-left text-xs"></i>
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
