import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';
import supabase from '../supabase';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [toast, setToast] = useState(null);
  const [users, setUsers] = useState([]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Listen for Supabase auth state changes (handles Google OAuth redirect callback)
  useEffect(() => {
    const syncGoogleUser = async (session) => {
      const supaUser = session.user;
      const token = session.access_token;

      localStorage.setItem('token', token);

      try {
        const res = await api.post('/auth/google', {
          name: supaUser.user_metadata?.full_name || supaUser.email.split('@')[0],
          email: supaUser.email,
          avatar: supaUser.user_metadata?.avatar_url
        });

        const userData = res.data.user;
        localStorage.setItem('user', JSON.stringify(userData));
        setCurrentUser(userData);
        showToast(`Selamat datang, ${userData.name}!`);
      } catch (err) {
        console.error('Google auth backend error:', err);
        showToast('Gagal sinkronisasi akun Google');
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session) {
          await syncGoogleUser(session);
        } else if (event === 'SIGNED_OUT') {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setCurrentUser(null);
          setCart([]);
        }
      }
    );

    // Check existing session on mount — menangani race condition saat OAuth
    // redirect: session sudah pulih sebelum listener SIGNED_IN terpasang.
    const initSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session && !localStorage.getItem('user')) {
        await syncGoogleUser(session);
      }
    };
    initSession();

    return () => subscription.unsubscribe();
  }, []);

  const refreshProducts = async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data);
    } catch (err) { console.error(err); }
  };

  const refreshCart = async () => {
    try {
      const res = await api.get('/cart');
      setCart(res.data);
    } catch (err) { console.error(err); }
  };

  // Fetch products on load
  useEffect(() => {
    api.get('/products').then(res => setProducts(res.data)).catch(console.error);
  }, []);

  // Fetch cart if user logged in (dikosongkan saat logout)
  const userId = currentUser?.id;
  useEffect(() => {
    if (!userId) return;
    api.get('/cart').then(res => setCart(res.data)).catch(console.error);
  }, [userId]);

  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setCurrentUser(res.data.user);
      showToast(`Selamat datang, ${res.data.user.name}!`);
      return { success: true, user: res.data.user };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Login gagal' };
    }
  };

  const loginWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) {
      showToast('Gagal login dengan Google');
      return { success: false, message: error.message };
    }
    // Redirect happens — onAuthStateChange handles the rest
    return { success: true };
  };

  const register = async (name, email, password) => {
    try {
      const res = await api.post('/auth/register', { name, email, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setCurrentUser(res.data.user);
      showToast(`Akun berhasil dibuat!`);
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Registrasi gagal' };
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentUser(null);
    setCart([]);
    showToast('Logout berhasil');
  };

  const addToCart = async (productId, qty = 1) => {
    if (!currentUser) { showToast('Login dulu!'); return false; }
    try {
      await api.post('/cart', { productId, qty });
      await refreshCart();
      showToast(qty > 1 ? `${qty} barang ditambahkan ke keranjang!` : 'Ditambahkan ke keranjang!');
      return true;
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal menambahkan');
      return false;
    }
  };

  const updateCartQty = async (productId, qty) => {
    if (qty < 1) return removeFromCart(productId);
    const previous = cart;
    setCart(prev => prev.map(i => (i.product_id === productId ? { ...i, qty } : i)));
    try {
      await api.put(`/cart/${productId}`, { qty });
    } catch (err) {
      setCart(previous);
      showToast(err.response?.data?.message || 'Gagal mengubah jumlah');
    }
  };

  const removeFromCart = async (productId) => {
    try {
      await api.delete(`/cart/${productId}`);
      setCart(prev => prev.filter(i => i.product_id !== productId));
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal menghapus barang');
    }
  };

  const clearCart = async () => {
    try {
      await api.delete('/cart');
      setCart([]);
    } catch (err) { console.error(err); }
  };

  const addProduct = async (productData) => {
    try {
      const res = await api.post('/products', productData);
      setProducts(prevProducts => [res.data, ...prevProducts]);
      return { success: true, product: res.data };
    } catch (err) {
      console.error("Gagal mengunggah barang:", err);
      showToast(err.response?.data?.message || 'Gagal mengunggah barang ke server.');
      return { success: false };
    }
  };

  // Ubah sebagian data barang sendiri, mis. { status: 'inactive' }
  const updateProduct = async (productId, changes) => {
    try {
      const res = await api.put(`/products/${productId}`, changes);
      await refreshProducts();
      return { success: true, product: res.data };
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal memperbarui barang.');
      return { success: false };
    }
  };

  const deleteProduct = async (productId) => {
    if (!window.confirm('Yakin ingin menghapus barang ini?')) return false;
    try {
      await api.delete(`/products/${productId}`);
      setProducts(prevProducts => prevProducts.filter(p => p.id !== productId));
      showToast('Barang berhasil dihapus!');
      return true;
    } catch (err) {
      console.error("Gagal menghapus barang:", err);
      showToast(err.response?.data?.message || 'Gagal menghapus barang.');
      return false;
    }
  };

  // Checkout seluruh isi keranjang; server memecah per penjual & menghitung total
  const placeOrder = async (shippingAddress) => {
    if (!currentUser || cart.length === 0) return { success: false };
    try {
      const res = await api.post('/orders', { shippingAddress });
      await Promise.all([refreshCart(), refreshProducts()]);
      showToast(res.data.message || 'Pesanan berhasil!');
      return { success: true };
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal membuat pesanan');
      await refreshCart();
      return { success: false };
    }
  };

  // Jalankan aksi pesanan: accept | reject | ship | cancel | complete
  const orderAction = async (orderId, action) => {
    try {
      await api.put(`/orders/${orderId}/action`, { action });
      refreshProducts();
      return true;
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal memperbarui pesanan');
      return false;
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data);
    } catch (err) { console.error(err); }
  };

  const value = {
    currentUser,
    setCurrentUser,
    products,
    setProducts,
    refreshProducts,
    cart,
    refreshCart,
    users,
    login,
    loginWithGoogle,
    register,
    logout,
    addToCart,
    removeFromCart,
    updateCartQty,
    clearCart,
    addProduct,
    updateProduct,
    deleteProduct,
    placeOrder,
    orderAction,
    fetchUsers,
    showToast,
    toast
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => useContext(AppContext);
