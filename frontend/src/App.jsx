import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { useApp } from './context/useApp';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './components/Home';
import RequireAuth from './components/ui/RequireAuth';
import { Empty, Loading } from './components/ui/States';

const ProductsPage = lazy(() => import('./components/ProductsPage'));
const ProductDetail = lazy(() => import('./components/ProductDetail'));
const SellerPage = lazy(() => import('./components/SellerPage'));
const CartPage = lazy(() => import('./components/CartPage'));
const Login = lazy(() => import('./components/Login'));
const Register = lazy(() => import('./components/Register'));
const ResetPassword = lazy(() => import('./components/ResetPassword'));
const SellerDashboard = lazy(() => import('./components/SellerDashboard'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const JualBarang = lazy(() => import('./components/JualBarang'));
const Favorites = lazy(() => import('./components/Favorites'));
const Orders = lazy(() => import('./components/Orders'));
const OrderDetail = lazy(() => import('./components/OrderDetail'));
const Chat = lazy(() => import('./components/Chat'));
const Notifications = lazy(() => import('./components/Notifications'));
const Profile = lazy(() => import('./components/Profile'));
const Courier = lazy(() => import('./components/Courier'));
const Help = lazy(() => import('./components/Help'));

const ScrollToTop = () => {
  const { pathname } = useLocation();
  const type = useNavigationType();
  // Tombol kembali mempertahankan posisi scroll
  useEffect(() => { if (type !== 'POP') window.scrollTo(0, 0); }, [pathname, type]);
  return null;
};

const auth = (page, admin) => <RequireAuth admin={admin}>{page}</RequireAuth>;

const App = () => {
  const { toast } = useApp();
  return (
    <div className="min-h-dvh flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn-primary">Lewati ke isi</a>
      <ScrollToTop />
      <Navbar />
      <main id="main" className="flex-1">
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/product/:id" element={<ProductDetail />} />
            <Route path="/toko/:id" element={<SellerPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/bantuan" element={<Help />} />
            <Route path="/cart" element={auth(<CartPage />)} />
            <Route path="/orders" element={auth(<Orders />)} />
            <Route path="/orders/:id" element={auth(<OrderDetail />)} />
            <Route path="/favorites" element={auth(<Favorites />)} />
            <Route path="/chat" element={auth(<Chat />)} />
            <Route path="/chat/:partnerId" element={auth(<Chat />)} />
            <Route path="/notifications" element={auth(<Notifications />)} />
            <Route path="/profile" element={auth(<Profile />)} />
            <Route path="/seller" element={auth(<SellerDashboard />)} />
            <Route path="/jual" element={auth(<JualBarang />)} />
            <Route path="/jual/:id" element={auth(<JualBarang />)} />
            <Route path="/kurir" element={auth(<Courier />, true)} />
            <Route path="/admin" element={auth(<AdminDashboard />, true)} />
            <Route path="*" element={<div className="page"><Empty icon="fa-map" title="Halaman tidak ditemukan" text="Tautannya mungkin salah atau sudah dipindah." to="/" action="Ke beranda" /></div>} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <div role="status" aria-live="polite" className="fixed bottom-20 md:bottom-6 inset-x-4 md:left-auto md:right-6 z-50 pointer-events-none flex justify-center">
        {toast && <p className="bg-ink text-white text-sm font-medium px-5 py-3 rounded-lg shadow-lg max-w-md">{toast}</p>}
      </div>
    </div>
  );
};

export default App;
