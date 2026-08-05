import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login, loginWithGoogle, showToast } = useApp();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const result = await login(email, password);

    if (result && result.success) {
      const userRole = result.user.role?.toLowerCase();
      if (userRole === 'admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } else {
      showToast(result.message || 'Login gagal');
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
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center p-16" style={{ background: 'linear-gradient(135deg, #16210F 0%, #1F3A12 30%, #2D4A1A 60%, #486C26 100%)' }}>
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/15 rounded-full blur-3xl animate-float"></div>
        <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-accent/8 rounded-full blur-3xl animate-float" style={{ animationDelay: '1.5s' }}></div>
        <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-white/[0.02] rounded-full blur-2xl animate-float" style={{ animationDelay: '0.8s' }}></div>
        <div className="absolute top-20 left-1/2 w-32 h-32 bg-[#FFD600]/5 rounded-full blur-[50px] animate-float" style={{ animationDelay: '2s' }}></div>

        <div className="relative z-10 text-center max-w-lg">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 mb-8 animate-glow-pulse">
            <span className="text-4xl font-extrabold text-white">
              V<span className="text-accent">S</span>
            </span>
          </div>
          <h2 className="text-4xl font-extrabold text-white mb-4 tracking-tight">
            Selamat Datang Kembali
          </h2>
          <p className="text-white/55 text-lg leading-relaxed">
            Masuk ke akunmu dan lanjutkan belanja hemat di marketplace khusus mahasiswa UPN Veteran Jawa Timur.
          </p>

          <div className="mt-12 space-y-4 text-left max-w-sm mx-auto">
            {[
              { icon: 'fa-shield-check', text: 'Belanja aman sesama mahasiswa UPN' },
              { icon: 'fa-hand-holding-dollar', text: 'Harga hemat, bisa nego' },
              { icon: 'fa-location-dot', text: 'COD area kampus' },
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

      {/* RIGHT — Login Form */}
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
              Masuk
            </h1>
            <p className="text-gray-500 text-sm font-medium">
              Belum punya akun?{' '}
              <Link to="/register" className="text-primary font-bold hover:underline">
                Daftar di sini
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

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-2">
                Email
              </label>
              <input
                type="email"
                placeholder="contoh@student.upnjatim.ac.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field-alt"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.1em] text-gray-500 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field-alt pr-12"
                  required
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

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-gray-500 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary/30" />
                <span className="font-medium">Ingat saya</span>
              </label>
              <button type="button" className="text-primary font-bold hover:underline">
                Lupa password?
              </button>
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
                  <i className="fa-solid fa-arrow-right-to-bracket"></i>
                  Masuk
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

export default Login;
