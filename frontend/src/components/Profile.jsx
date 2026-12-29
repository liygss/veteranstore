import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/useApp';
import { compressImage } from '../utils';
import Avatar from './ui/Avatar';
import PriceInput from './ui/PriceInput';

const Profile = () => {
  const { currentUser, updateProfile, logout, showToast } = useApp();
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [form, setForm] = useState({
    name: currentUser.name, phone: currentUser.phone ? `0${currentUser.phone.slice(2)}` : '',
    faculty: currentUser.faculty || '', bio: currentUser.bio || '', payment_info: currentUser.payment_info || '',
    pickup_address: currentUser.pickup_address || '', self_delivery: currentUser.self_delivery, delivery_fee: String(currentUser.delivery_fee),
  });
  const [avatar, setAvatar] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const pickAvatar = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      setAvatar(await compressImage(file, 400));
    } catch {
      showToast('Foto tidak bisa dibaca. Pakai JPG, PNG, atau WebP.');
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    if (await updateProfile({ ...form, delivery_fee: Number(form.delivery_fee), ...(avatar && { avatar }) })) setAvatar(null);
    setBusy(false);
  };

  const links = [
    ['/orders', 'fa-receipt', 'Pesanan saya'], ['/seller', 'fa-store', 'Toko saya'], ['/favorites', 'fa-heart', 'Favorit'], ['/bantuan', 'fa-circle-question', 'Bantuan'],
    ...(currentUser.role === 'admin' ? [['/kurir', 'fa-motorcycle', 'Kurir'], ['/admin', 'fa-shield-halved', 'Dashboard admin']] : []),
  ];

  return (
    <div className="page max-w-2xl">
      <h1 className="page-title mb-5">Akun</h1>
      <nav aria-label="Menu akun" className="card divide-y divide-line mb-6 md:hidden">
        {links.map(([to, icon, label]) => (
          <Link key={to} to={to} className="flex items-center gap-3 px-4 min-h-12 text-sm font-medium">
            <i className={`fa-solid ${icon} w-5 text-center text-primary`} aria-hidden="true"></i>{label}<i className="fa-solid fa-chevron-right text-xs text-muted ml-auto" aria-hidden="true"></i>
          </Link>
        ))}
      </nav>

      <form onSubmit={submit} className="card p-5 md:p-6 space-y-5">
        <div className="flex items-center gap-4">
          <Avatar user={{ ...currentUser, avatar: avatar || currentUser.avatar }} className="w-16 h-16 text-xl" />
          <div className="min-w-0">
            <button type="button" onClick={() => fileInput.current.click()} className="btn-outline">Ganti foto</button>
            <input ref={fileInput} type="file" accept="image/*" hidden onChange={pickAvatar} />
            <p className="text-sm text-muted mt-2 truncate">{currentUser.email}</p>
          </div>
        </div>
        <div><label htmlFor="name" className="label">Nama</label>
          <input id="name" required maxLength={80} autoComplete="name" value={form.name} onChange={set('name')} className="input" /></div>
        <div><label htmlFor="phone" className="label">Nomor WhatsApp</label>
          <input id="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} className="input" placeholder="081234567890" />
          <p className="hint">Hanya terlihat oleh orang yang bertransaksi denganmu.</p></div>
        <div><label htmlFor="payment_info" className="label">Rekening / e-wallet untuk menerima transfer</label>
          <textarea id="payment_info" rows={2} maxLength={300} value={form.payment_info} onChange={set('payment_info')} className="input" placeholder="BCA 1234567890 a.n. Nama Lengkap" />
          <p className="hint">Hanya terlihat oleh pembeli yang pesanannya sudah kamu terima.</p></div>
        <div><label htmlFor="pickup_address" className="label">Alamat jemput barang</label>
          <textarea id="pickup_address" rows={2} maxLength={300} value={form.pickup_address} onChange={set('pickup_address')} className="input" placeholder="Nama kos, jalan, dan patokan" />
          <p className="hint">Tempat kurir menjemput barang jualanmu. Hanya terlihat oleh kurir.</p></div>
        <div>
          <label className="flex items-center gap-3 min-h-11 text-sm font-semibold cursor-pointer">
            <input type="checkbox" checked={form.self_delivery} onChange={e => setForm(f => ({ ...f, self_delivery: e.target.checked }))} className="w-5 h-5 accent-primary" />
            Saya bisa mengantar barang sendiri
          </label>
          {form.self_delivery && (
            <div className="mt-2"><label htmlFor="delivery_fee" className="label">Ongkir darimu (Rp)</label>
              <PriceInput id="delivery_fee" maxDigits={7} value={form.delivery_fee} onChange={fee => setForm(f => ({ ...f, delivery_fee: fee }))} placeholder="0" />
              <p className="hint">Isi 0 untuk gratis ongkir. Pembeli melihatnya saat checkout dan membayarnya bersama harga barang.</p></div>
          )}
        </div>
        <div><label htmlFor="faculty" className="label">Fakultas / prodi</label>
          <input id="faculty" maxLength={80} value={form.faculty} onChange={set('faculty')} className="input" /></div>
        <div><label htmlFor="bio" className="label">Tentang tokomu <span className="font-normal text-muted">(opsional)</span></label>
          <textarea id="bio" rows={3} maxLength={300} value={form.bio} onChange={set('bio')} className="input" /></div>
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Menyimpan...' : 'Simpan profil'}</button>
      </form>

      <div className="flex flex-wrap gap-3 mt-6">
        <Link to="/reset-password" className="btn-outline">Ganti password</Link>
        <button onClick={() => { logout(); navigate('/'); }} className="btn-danger">Keluar</button>
      </div>
    </div>
  );
};

export default Profile;
