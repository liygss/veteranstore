import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import { disconnectPush, syncPush } from '../push';
import supabase from '../supabase';
import { errorMessage } from '../utils';
import { AppContext } from './useApp';

const NO_COUNTS = { messages: 0, notifications: 0 };

const AUTH_ERRORS = [
  [/invalid login credentials/i, 'Email atau password salah.'],
  [/email not confirmed/i, 'Email belum diverifikasi. Buka tautan di emailmu dulu.'],
  [/already registered/i, 'Email ini sudah terdaftar. Silakan masuk.'],
  [/logins are disabled|signups are disabled|provider is not enabled|signups not allowed/i, 'Metode masuk ini belum diaktifkan oleh admin situs.'],
  [/EMAIL_NOT_ALLOWED|database error saving/i, 'Hanya email mahasiswa UPN yang bisa dipakai.'],
  [/rate limit|security purposes/i, 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'],
  [/password/i, 'Password terlalu lemah atau sama dengan yang lama.'],
];
const authMessage = (message = '') =>
  AUTH_ERRORS.find(([pattern]) => pattern.test(message))?.[1] || 'Terjadi gangguan. Coba lagi.';

export const AppProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [cart, setCart] = useState([]);
  const [favorites, setFavorites] = useState(() => new Set());
  const [counts, setCounts] = useState(NO_COUNTS);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = useCallback((message) => {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  // Supabase Auth satu-satunya sumber sesi; profil & role diambil dari backend
  useEffect(() => {
    let loadedFor = null;

    const clear = () => {
      loadedFor = null;
      setCurrentUser(null);
      setCart([]);
      setFavorites(new Set());
      setCounts(NO_COUNTS);
      setAuthReady(true);
    };

    const loadProfile = async (userId) => {
      if (loadedFor === userId) return; // SIGNED_IN juga terpicu setiap tab kembali aktif
      loadedFor = userId;
      try {
        const { data } = await api.get('/auth/me');
        if (loadedFor === userId) setCurrentUser(data.user);
      } catch (err) {
        loadedFor = null;
        showToast(errorMessage(err));
        if ([401, 403].includes(err.response?.status)) await supabase.auth.signOut();
      } finally {
        setAuthReady(true);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Ditunda: memanggil supabase.auth di dalam callback ini bisa membuat deadlock
      setTimeout(() => (session ? loadProfile(session.user.id) : clear()), 0);
    });

    // Login Google yang ditolak kembali dengan pesan error di URL
    const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search);
    const urlError = params.get('error_description');
    if (urlError) {
      window.history.replaceState(null, '', window.location.pathname);
      setTimeout(() => showToast(/expired|invalid/i.test(urlError)
        ? 'Tautan sudah kedaluwarsa. Minta tautan baru.'
        : authMessage(urlError)), 0);
    }
    return () => subscription.unsubscribe();
  }, [showToast]);

  const userId = currentUser?.id;

  const refreshCart = useCallback(async () => {
    const { data } = await api.get('/cart');
    setCart(data);
  }, []);

  const refreshCounts = useCallback(() =>
    api.get('/notifications/counts').then(res => setCounts(res.data)).catch(() => {}), []);

  useEffect(() => {
    if (!userId) return;
    api.get('/cart').then(res => setCart(res.data)).catch(console.error);
    api.get('/favorites').then(res => setFavorites(new Set(res.data.map(p => p.id)))).catch(console.error);
    refreshCounts();
    syncPush(userId).catch(console.error);
    const timer = setInterval(() => { if (!document.hidden) refreshCounts(); }, 30_000);
    return () => clearInterval(timer);
  }, [userId, refreshCounts]);

  // Jalankan aksi; jika gagal tampilkan pesannya dan kembalikan false
  const attempt = async (action, successMessage) => {
    try {
      const result = await action();
      if (successMessage) showToast(successMessage);
      return result ?? true;
    } catch (err) {
      showToast(errorMessage(err));
      return false;
    }
  };

  // ── Akun: hasilnya { error } supaya form bisa menampilkan pesan di tempatnya ──
  const authResult = async (promise) => {
    const { data, error } = await promise;
    return error ? { error: authMessage(error.message) } : { data };
  };
  const login = (email, password) => authResult(supabase.auth.signInWithPassword({ email, password }));
  const loginWithGoogle = () => authResult(supabase.auth.signInWithOAuth({
    provider: 'google',
    // hd: Google hanya menawarkan akun kampus. Penegakan sebenarnya di trigger database.
    options: { redirectTo: window.location.origin, queryParams: { hd: 'student.upnjatim.ac.id', prompt: 'select_account' } },
  }));
  const register = async (name, email, password) => {
    try {
      const { data } = await api.post('/auth/check-email', { email });
      if (!data.allowed) return { error: 'Pakai email mahasiswa UPN, misalnya npm@student.upnjatim.ac.id.' };
    } catch (err) {
      return { error: errorMessage(err) };
    }
    return authResult(supabase.auth.signUp({
      email, password, options: { data: { name }, emailRedirectTo: window.location.origin },
    }));
  };
  const requestPasswordReset = (email) => authResult(supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  }));
  const updatePassword = (password) => authResult(supabase.auth.updateUser({ password }));
  const logout = async () => {
    await disconnectPush().catch(console.error); // supaya kabar akun ini tidak muncul untuk pemakai browser berikutnya
    await supabase.auth.signOut({ scope: 'local' });
    showToast('Kamu sudah keluar');
  };

  const updateProfile = (changes) => attempt(async () => {
    const { data } = await api.put('/auth/me', changes);
    setCurrentUser(data.user);
  }, 'Profil disimpan');

  // ── Keranjang & favorit ──
  const addToCart = (productId, qty = 1, message = 'Masuk ke keranjang') => attempt(async () => {
    await api.post('/cart', { productId, qty });
    await refreshCart();
  }, message);

  const updateCartQty = (productId, qty) => attempt(async () => {
    const previous = cart;
    setCart(items => items.map(i => (i.product_id === productId ? { ...i, qty } : i)));
    try {
      await api.put(`/cart/${productId}`, { qty });
    } catch (err) {
      setCart(previous);
      throw err;
    }
  });

  const removeFromCart = (productId) => attempt(async () => {
    await api.delete(`/cart/${productId}`);
    setCart(items => items.filter(i => i.product_id !== productId));
  });

  const toggleFavorite = (productId) => {
    const liked = favorites.has(productId);
    const set = (on) => setFavorites(prev => {
      const next = new Set(prev);
      if (on) next.add(productId); else next.delete(productId);
      return next;
    });
    set(!liked);
    return attempt(async () => {
      try {
        await (liked ? api.delete(`/favorites/${productId}`) : api.put(`/favorites/${productId}`));
      } catch (err) {
        set(liked);
        throw err;
      }
    }, liked ? 'Dihapus dari favorit' : 'Disimpan ke favorit');
  };

  const value = {
    currentUser, authReady, cart, favorites, counts, toast,
    showToast, attempt, refreshCart, refreshCounts,
    login, loginWithGoogle, register, requestPasswordReset, updatePassword, logout, updateProfile,
    addToCart, updateCartQty, removeFromCart, toggleFavorite,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
