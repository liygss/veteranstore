import { Link } from 'react-router-dom';

export const Loading = ({ text = 'Memuat...' }) => (
  <p role="status" className="text-sm text-muted text-center py-16">
    <i className="fa-solid fa-spinner animate-spin mr-2" aria-hidden="true"></i>{text}
  </p>
);

export const Empty = ({ icon, title, text, to, action }) => (
  <div className="card text-center px-6 py-14">
    <i className={`fa-solid ${icon} text-3xl text-primary mb-4`} aria-hidden="true"></i>
    <h2 className="text-lg font-bold">{title}</h2>
    <p className="text-sm text-muted mt-1 max-w-sm mx-auto">{text}</p>
    {to && <Link to={to} className="btn-primary mt-5">{action}</Link>}
  </div>
);

export const LoadError = ({ message, onRetry }) => (
  <div role="alert" className="card text-center px-6 py-14">
    <h2 className="text-lg font-bold">Gagal memuat</h2>
    <p className="text-sm text-muted mt-1">{message}</p>
    {onRetry && <button onClick={onRetry} className="btn-outline mt-5">Coba lagi</button>}
  </div>
);

export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="product-grid" role="status" aria-label="Memuat barang">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="card overflow-hidden">
        <div className="skeleton aspect-square rounded-none"></div>
        <div className="p-3 space-y-2"><div className="skeleton h-4"></div><div className="skeleton h-4 w-1/2"></div></div>
      </div>
    ))}
  </div>
);
