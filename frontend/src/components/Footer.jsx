import { Link } from 'react-router-dom';

const Footer = () => (
  <footer className="bg-ink text-white mt-12 pb-20 md:pb-0">
    <div className="container-page py-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
      <div>
        <p className="font-display font-bold">Veteran Store</p>
        <p className="text-sm text-white/70 mt-1">Jual beli barang antar mahasiswa UPN &ldquo;Veteran&rdquo; Jawa Timur.</p>
      </div>
      <nav aria-label="Tautan bawah" className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/85">
        <Link to="/products" className="hover:text-white hover:underline">Semua barang</Link>
        <Link to="/jual" className="hover:text-white hover:underline">Jual barang</Link>
        <Link to="/bantuan" className="hover:text-white hover:underline">Bantuan</Link>
        <Link to="/bantuan#ketentuan" className="hover:text-white hover:underline">Ketentuan &amp; privasi</Link>
      </nav>
    </div>
  </footer>
);

export default Footer;
