import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useApp } from '../context/useApp';
import useFetch from '../hooks/useFetch';
import { formatTime } from '../utils';
import PushPrompt from './ui/PushPrompt';
import { Empty, LoadError, Loading } from './ui/States';

const Notifications = () => {
  const { refreshCounts } = useApp();
  const { data, loading, error, reload } = useFetch('/notifications');
  const hasUnread = data?.some(n => !n.read_at);

  useEffect(() => {
    if (hasUnread) api.post('/notifications/read').then(refreshCounts).catch(console.error);
  }, [hasUnread, refreshCounts]);

  return (
    <div className="page max-w-2xl">
      <h1 className="page-title mb-5">Notifikasi</h1>
      <PushPrompt manage className="mb-5" text="Kabar pesanan, tawaran, dan chat muncul di HP atau laptopmu, walau website ditutup." />
      {loading ? <Loading /> : error ? <LoadError message={error} onRetry={reload} />
        : data.length === 0 ? <Empty icon="fa-bell" title="Belum ada notifikasi" text="Kabar soal pesanan dan ulasan akan muncul di sini." />
        : (
          <ul className="card divide-y divide-line overflow-hidden">
            {data.map(n => (
              <li key={n.id}>
                <Link to={n.link || '/'} className={`block p-4 text-sm hover:bg-bg-custom ${n.read_at ? '' : 'bg-primary-light'}`}>
                  <span className="flex justify-between gap-3"><span className="font-semibold">{n.title}{!n.read_at && <span className="sr-only"> (baru)</span>}</span><span className="text-xs text-muted shrink-0">{formatTime(n.created_at)}</span></span>
                  {n.body && <span className="block text-muted mt-0.5 wrap-anywhere">{n.body}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
};

export default Notifications;
