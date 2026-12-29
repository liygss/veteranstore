import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useApp } from '../context/useApp';
import useFetch from '../hooks/useFetch';
import { CATEGORIES, CONDITIONS } from '../constants';
import { compressImage, errorMessage } from '../utils';
import PriceInput from './ui/PriceInput';
import { LoadError, Loading } from './ui/States';

const MAX_PHOTOS = 5;
const EMPTY = { name: '', description: '', price: '', stock: 1, category: '', condition: 'Baik', size: '', negotiable: true, images: [] };

const ProductForm = ({ product }) => {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const fileInput = useRef(null);
  const [form, setForm] = useState(() => (product
    ? Object.fromEntries(Object.keys(EMPTY).map(k => [k, product[k] ?? '']))
    : EMPTY));
  const [processing, setProcessing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const addPhotos = async (files) => {
    const photos = [...files].filter(f => f.type.startsWith('image/'));
    const room = MAX_PHOTOS - form.images.length;
    if (photos.length === 0) return;
    if (photos.length > room) showToast(`Maksimal ${MAX_PHOTOS} foto. Sisanya dilewati.`);
    setProcessing(true);
    const results = await Promise.allSettled(photos.slice(0, room).map(f => compressImage(f)));
    setProcessing(false);
    const ready = results.filter(r => r.status === 'fulfilled').map(r => r.value);
    if (ready.length < results.length) showToast('Ada foto yang tidak bisa dibaca. Pakai JPG, PNG, atau WebP.');
    setForm(f => ({ ...f, images: [...f.images, ...ready].slice(0, MAX_PHOTOS) }));
  };
  const removePhoto = (index) => setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== index) }));
  const makeCover = (index) => setForm(f => ({ ...f, images: [f.images[index], ...f.images.filter((_, i) => i !== index)] }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.images.length === 0) return setError('Tambahkan minimal 1 foto barang.');
    setError(null);
    setBusy(true);
    const payload = { ...form, price: Number(form.price), stock: Number(form.stock) };
    if (product && payload.stock === product.stock) delete payload.stock;
    try {
      const { data } = await (product ? api.put(`/products/${product.id}`, payload) : api.post('/products', payload));
      showToast(product ? 'Perubahan disimpan' : 'Barangmu sudah tampil di katalog');
      navigate(`/product/${data.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="page max-w-2xl">
      <h1 className="page-title mb-5">{product ? 'Ubah barang' : 'Jual barang'}</h1>
      <form onSubmit={submit} className="card p-5 md:p-6 space-y-5">
        <fieldset onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); addPhotos(e.dataTransfer.files); }}>
          <legend className="label">Foto barang ({form.images.length}/{MAX_PHOTOS})</legend>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {form.images.map((src, i) => (
              <div key={src.slice(-60) + i}>
                <div className="relative">
                  <img src={src} alt={`Foto ${i + 1}`} className="w-full aspect-square object-cover rounded-lg border border-line" />
                  <button type="button" onClick={() => removePhoto(i)} aria-label={`Hapus foto ${i + 1}`} className="absolute top-1 right-1 w-8 h-8 rounded-md bg-ink/80 text-white">
                    <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                  </button>
                </div>
                {i === 0 ? <p className="text-xs text-center mt-1 font-semibold">Foto utama</p>
                  : <button type="button" onClick={() => makeCover(i)} className="text-xs link w-full mt-1 min-h-6">Jadikan utama</button>}
              </div>
            ))}
            {form.images.length < MAX_PHOTOS && (
              <button type="button" disabled={processing} onClick={() => fileInput.current.click()} className="aspect-square rounded-lg border-2 border-dashed border-[#8C9486] text-sm text-muted hover:border-primary hover:text-primary flex flex-col items-center justify-center gap-1">
                <i className={`fa-solid ${processing ? 'fa-spinner animate-spin' : 'fa-camera'} text-lg`} aria-hidden="true"></i>{processing ? 'Memproses' : 'Tambah'}
              </button>
            )}
          </div>
          <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={e => { addPhotos(e.target.files); e.target.value = ''; }} />
          <p className="hint">Foto asli dari beberapa sisi, termasuk bagian yang cacat jika ada.</p>
        </fieldset>

        <div>
          <label htmlFor="name" className="label">Nama barang</label>
          <input id="name" required minLength={3} maxLength={120} value={form.name} onChange={set('name')} className="input" placeholder="Kalkulator Casio fx-991EX" />
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="category" className="label">Kategori</label>
            <select id="category" required value={form.category} onChange={set('category')} className="input">
              <option value="">Pilih kategori</option>
              {CATEGORIES.map(c => <option key={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="condition" className="label">Kondisi</label>
            <select id="condition" required value={form.condition} onChange={set('condition')} className="input">
              {CONDITIONS.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="price" className="label">Harga (Rp)</label>
            <PriceInput id="price" required value={form.price} onChange={price => setForm(f => ({ ...f, price }))} placeholder="50.000" />
          </div>
          <div>
            <label htmlFor="stock" className="label">Stok</label>
            <input id="stock" type="number" required min={product ? 0 : 1} max="999" value={form.stock} onChange={set('stock')} className="input" />
          </div>
        </div>
        <label className="flex items-center gap-3 min-h-11 text-sm cursor-pointer">
          <input type="checkbox" checked={form.negotiable} onChange={e => setForm(f => ({ ...f, negotiable: e.target.checked }))} className="w-5 h-5 accent-primary" />
          Pembeli boleh menawar harga
        </label>
        <div>
          <label htmlFor="size" className="label">Ukuran <span className="font-normal text-muted">(opsional)</span></label>
          <input id="size" maxLength={40} value={form.size} onChange={set('size')} className="input" placeholder="L, 42, atau 60 x 40 cm" />
        </div>
        <div>
          <label htmlFor="description" className="label">Deskripsi</label>
          <textarea id="description" required maxLength={3000} rows={5} value={form.description} onChange={set('description')} className="input" placeholder="Lama pemakaian, kelengkapan, dan kekurangan barang" />
        </div>
        {error && <p role="alert" className="text-sm text-red-800 bg-red-50 rounded-lg p-3">{error}</p>}
        <button disabled={busy || processing} className="btn-primary w-full">{busy ? 'Menyimpan...' : product ? 'Simpan perubahan' : 'Pasang barang'}</button>
      </form>
    </div>
  );
};

const JualBarang = () => {
  const { id } = useParams();
  const { currentUser } = useApp();
  const { data, loading, error, reload } = useFetch(id ? `/products/${id}` : null);
  if (!id) return <ProductForm key="new" />;
  if (loading) return <Loading text="Memuat barang..." />;
  if (error) return <div className="page"><LoadError message={error} onRetry={reload} /></div>;
  if (data.seller_id !== currentUser.id && currentUser.role !== 'admin') return <div className="page"><LoadError message="Ini bukan barangmu." /></div>;
  return <ProductForm key={id} product={data} />;
};

export default JualBarang;
