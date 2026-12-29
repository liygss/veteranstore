import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useApp } from '../context/useApp';
import useFetch from '../hooks/useFetch';
import { errorMessage, formatTime, rupiah } from '../utils';
import Avatar from './ui/Avatar';
import ProductImage from './ui/ProductImage';
import { LoadError, Loading } from './ui/States';

const POLL_MS = 4000;

// Gabungkan tanpa duplikat: pesan sendiri bisa datang dari POST dan dari polling
const merge = (current, incoming) => {
  const known = new Set(current.map(m => m.id));
  const fresh = incoming.filter(m => !known.has(m.id));
  return fresh.length ? [...current, ...fresh].sort((a, b) => a.id - b.id) : current;
};

const ProductSnippet = ({ product }) => (
  <Link to={`/product/${product.id}`} className="flex items-center gap-2 bg-white text-ink rounded-lg p-2 mb-2 border border-line">
    <ProductImage src={product.images?.[0]} className="w-10 h-10 rounded shrink-0" />
    <span className="min-w-0 text-xs"><span className="block truncate font-medium">{product.name}</span><span className="price">{rupiah(product.price)}</span></span>
  </Link>
);

const Thread = ({ partnerId, onActivity }) => {
  const { currentUser, refreshCounts, attempt } = useApp();
  const [params, setParams] = useSearchParams();
  const productId = params.get('product');
  const { data: attached } = useFetch(productId ? `/products/${productId}` : null);
  const [partner, setPartner] = useState(null);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const list = useRef(null);
  const lastId = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let timer;
    const poll = async () => {
      if (!document.hidden || lastId.current === 0) {
        try {
          const { data } = await api.get(`/chat/${partnerId}?after=${lastId.current}`);
          if (cancelled) return;
          setPartner(data.partner);
          setError(null);
          if (data.messages.length > 0) {
            lastId.current = Math.max(lastId.current, data.messages.at(-1).id);
            setMessages(current => merge(current, data.messages));
            refreshCounts();
            onActivity();
          }
        } catch (err) {
          if (!cancelled) setError(errorMessage(err));
        }
      }
      if (!cancelled) timer = setTimeout(poll, POLL_MS);
    };
    poll();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [partnerId, refreshCounts, onActivity]);

  const newest = messages.at(-1)?.id;
  useEffect(() => { list.current?.scrollTo(0, list.current.scrollHeight); }, [newest]);

  const send = async (e) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    // lastId sengaja tidak dimajukan: pesan lawan bicara yang masuk bersamaan tetap terambil polling
    const ok = await attempt(async () => {
      const { data } = await api.post(`/chat/${partnerId}`, { body, productId: attached?.id });
      setMessages(current => merge(current, [data]));
      setDraft('');
      if (productId) setParams({}, { replace: true });
      onActivity();
    });
    setSending(false);
    return ok;
  };

  if (!partner) return error ? <LoadError message={error} /> : <Loading text="Memuat percakapan..." />;

  return (
    <div className="card flex flex-col h-[calc(100dvh-11rem)] md:h-[calc(100dvh-15rem)] min-h-80">
      <header className="flex items-center gap-3 p-3 border-b border-line">
        <Link to="/chat" className="btn-icon md:hidden" aria-label="Kembali ke daftar chat"><i className="fa-solid fa-arrow-left" aria-hidden="true"></i></Link>
        <Avatar user={partner} />
        <div className="min-w-0">
          <Link to={`/toko/${partner.id}`} className="font-semibold text-sm hover:underline block truncate">{partner.name}</Link>
          {partner.faculty && <p className="text-xs text-muted">{partner.faculty}</p>}
        </div>
      </header>
      <div ref={list} role="log" aria-label="Pesan" tabIndex={0} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && <p className="text-sm text-muted text-center py-8">Belum ada pesan. Tanyakan kondisi barang atau tempat ketemuan.</p>}
        {messages.map(m => {
          const mine = m.sender_id === currentUser.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : ''}`}>
              <div className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-sm ${mine ? 'bg-primary-dark text-white' : 'bg-bg-custom'}`}>
                {m.product && <ProductSnippet product={m.product} />}
                <p className="whitespace-pre-wrap wrap-anywhere">{m.body}</p>
                <p className={`text-xs mt-1 ${mine ? 'text-white/75' : 'text-muted'}`}>{formatTime(m.created_at)}</p>
              </div>
            </div>
          );
        })}
      </div>
      {error && <p role="alert" className="text-xs text-red-800 bg-red-50 px-4 py-2">{error} Mencoba lagi...</p>}
      <form onSubmit={send} className="p-3 border-t border-line">
        {attached && <ProductSnippet product={attached} />}
        <div className="flex gap-2">
          <input value={draft} onChange={e => setDraft(e.target.value)} maxLength={2000} aria-label="Tulis pesan" placeholder="Tulis pesan" autoComplete="off" className="input flex-1" />
          <button disabled={!draft.trim() || sending} className="btn-primary px-4" aria-label="Kirim"><i className="fa-solid fa-paper-plane" aria-hidden="true"></i></button>
        </div>
      </form>
    </div>
  );
};

const Chat = () => {
  const { partnerId } = useParams();
  const { currentUser } = useApp();
  const { data, loading, error, reload } = useFetch('/chat');

  return (
    <div className="page">
      <h1 className={`page-title mb-5 ${partnerId ? 'hidden md:block' : ''}`}>Chat</h1>
      <div className="grid md:grid-cols-[300px_1fr] gap-4 items-start">
        <div className={partnerId ? 'hidden md:block' : ''}>
          {loading ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : data.length === 0 ? (
            <p className="card p-5 text-sm text-muted">Belum ada percakapan. Buka halaman barang lalu tekan &ldquo;Chat&rdquo; untuk bertanya ke penjual.</p>
          ) : (
            <ul className="card divide-y divide-line overflow-hidden">
              {data.map(c => (
                <li key={c.id}>
                  <Link to={`/chat/${c.partner_id}`} aria-current={partnerId === c.partner_id ? 'page' : undefined}
                    className={`flex items-center gap-3 p-3 ${partnerId === c.partner_id ? 'bg-primary-light' : 'hover:bg-bg-custom'}`}>
                    <Avatar user={{ name: c.partner_name, avatar: c.partner_avatar }} className="w-10 h-10 text-sm" />
                    <span className="flex-1 min-w-0 text-sm">
                      <span className="flex justify-between gap-2"><span className="font-semibold truncate">{c.partner_name}</span><span className="text-xs text-muted shrink-0">{formatTime(c.last_message_at)}</span></span>
                      <span className={`block truncate ${c.unread > 0 ? 'font-semibold' : 'text-muted'}`}>{c.last_sender === currentUser.id && 'Kamu: '}{c.last_body}</span>
                    </span>
                    {c.unread > 0 && partnerId !== c.partner_id && <span className="badge bg-red-700 text-white">{c.unread}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        {partnerId ? <Thread key={partnerId} partnerId={partnerId} onActivity={reload} />
          : <p className="hidden md:block card p-10 text-sm text-muted text-center">Pilih percakapan untuk membaca pesannya.</p>}
      </div>
    </div>
  );
};

export default Chat;
