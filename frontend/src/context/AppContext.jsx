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
  const [orders, setOrders] = useState([]);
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

  // Fetch products on load
  useEffect(() => {
    api.get('/products').then(res => setProducts(res.data)).catch(console.error);
  }, []);

  // Fetch cart if user logged in
  useEffect(() => {
    if (currentUser) {
      api.get(`/cart/${currentUser.id}`).then(res => setCart(res.data)).catch(console.error);
    } else {
      setCart([]);
    }
  }, [currentUser]);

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

  const register = async (name, email, password, role = 'customer') => {
    try {
      const res = await api.post('/auth/register', { name, email, password, role });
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
      await api.post('/cart', { userId: currentUser.id, productId, qty });
      const res = await api.get(`/cart/${currentUser.id}`);
      setCart(res.data);
      showToast('Ditambahkan ke keranjang!');
      return true;
    } catch (err) {
      showToast('Gagal menambahkan');
      return false;
    }
  };

  const removeFromCart = async (productId) => {
    try {
      await api.delete(`/cart?userId=${currentUser.id}&productId=${productId}`);
      const res = await api.get(`/cart/${currentUser.id}`);
      setCart(res.data);
    } catch (err) { console.error(err); }
  };

  const updateCartQty = async (productId, qty) => {
    if (qty <= 0) { removeFromCart(productId); return; }
    try {
      await api.delete(`/cart?userId=${currentUser.id}&productId=${productId}`);
      await api.post('/cart', { userId: currentUser.id, productId, qty });
      const res = await api.get(`/cart/${currentUser.id}`);
      setCart(res.data);
    } catch (err) { console.error(err); }
  };

  const clearCart = async () => {
    try {
      await api.delete(`/cart/clear/${currentUser.id}`);
      setCart([]);
    } catch (err) { console.error(err); }
  };

  const addProduct = async (productData) => {
    try {
      const res = await api.post('/products', productData);
      setProducts(prevProducts => [res.data, ...prevProducts]);
      return { success: true };
    } catch (err) {
      console.error("Gagal mengunggah barang:", err);
      showToast(err.response?.data?.message || 'Gagal mengunggah barang ke server.');
      return { success: false };
    }
  };

  const deleteProduct = async (productId) => {
    if (!window.confirm('Yakin ingin menghapus barang ini?')) return;
    try {
      await api.delete(`/products/${productId}`);
      setProducts(prevProducts => prevProducts.filter(p => p.id !== productId));
      showToast('Barang berhasil dihapus!');
    } catch (err) {
      console.error("Gagal menghapus barang:", err);
      showToast(err.response?.data?.message || 'Gagal menghapus barang.');
    }
  };

  const placeOrder = async (shippingAddress) => {
    if (!currentUser || cart.length === 0) return { success: false };
    const items = cart.map(item => {
      const p = products.find(pr => pr.id === item.product_id);
      return { productId: item.product_id, qty: item.qty, name: p?.name, price: p?.price };
    });
    const total = items.reduce((s, i) => s + (i.price || 0) * i.qty, 0);
    try {
      await api.post('/orders', { userId: currentUser.id, items, total, shippingAddress });
      await clearCart();
      showToast('Pesanan berhasil!');
      return { success: true };
    } catch (err) {
      showToast('Gagal membuat pesanan');
      return { success: false };
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status });
      showToast(`Status diubah ke ${status}`);
      await fetchOrders();
    } catch (err) { console.error(err); }
  };

  const fetchOrders = async () => {
    try {
      const res = await api.get('/orders/all');
      setOrders(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchMyOrders = async () => {
    try {
      const res = await api.get('/orders/my');
      setOrders(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchSellerOrders = async () => {
    try {
      const res = await api.get('/orders/seller');
      setOrders(res.data);
    } catch (err) { console.error(err); }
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
    cart,
    setCart,
    orders,
    setOrders,
    users,
    setUsers,
    login,
    loginWithGoogle,
    register,
    logout,
    addToCart,
    removeFromCart,
    updateCartQty,
    clearCart,
    addProduct,
    deleteProduct,
    placeOrder,
    updateOrderStatus,
    fetchOrders,
    fetchMyOrders,
    fetchSellerOrders,
    fetchUsers,
    showToast,
    toast
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => useContext(AppContext);
