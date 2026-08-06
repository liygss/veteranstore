import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './components/Home';
import ProductsPage from './components/ProductsPage';
import ProductDetail from './components/ProductDetail';
import CartPage from './components/CartPage';
import Login from './components/Login';
import Register from './components/Register';
import SellerDashboard from './components/SellerDashboard';
import AdminDashboard from './components/AdminDashboard';
import JualBarang from './components/JualBarang'; 

// Tambahkan import komponen baru di sini
import Favorites from './components/Favorites';
import Orders from './components/Orders';
import Chat from './components/Chat';

function App() {
  const { toast } = useApp();
  const location = useLocation();

  return (
    <>
      <Navbar />
      <main key={location.pathname} className="page-enter">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/seller" element={<SellerDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/jual" element={<JualBarang />} />
          
          {/* Tambahkan rute untuk menu baru di sini */}
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/chat" element={<Chat />} />
          
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <Footer />
      {toast && (
        <div className="fixed bottom-6 right-6 bg-ink text-white px-6 py-3 rounded-2xl shadow-elevated z-50 animate-fade-up font-sans font-bold">
          {toast}
        </div>
      )}
    </>
  );
}

export default App;