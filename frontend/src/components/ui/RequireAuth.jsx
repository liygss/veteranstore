import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../../context/useApp';
import { Empty, Loading } from './States';

const RequireAuth = ({ children, admin = false }) => {
  const { currentUser, authReady } = useApp();
  const { pathname, search } = useLocation();
  if (!authReady) return <Loading />;
  if (!currentUser) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  if (admin && currentUser.role !== 'admin') {
    return <div className="page"><Empty icon="fa-lock" title="Khusus admin" text="Akunmu tidak punya akses ke halaman ini." to="/" action="Ke beranda" /></div>;
  }
  return children;
};

export default RequireAuth;
