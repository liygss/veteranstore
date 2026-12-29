import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useApp } from '../context/useApp';
import useFetch from '../hooks/useFetch';
import { compressImage, formatDateTime, rupiah } from '../utils';
import { ActionModal } from './OrderCard';
import PriceInput from './ui/PriceInput';
import { LoadError, Loading } from './ui/States';

const Stop = ({ label, user, phone, address }) => (
  <div className="text-sm wrap-anywhere">
    <p className="text-muted">{label}</p>
    <p className="font-semibold">{user?.name || 'Akun terhapus'}</p>
    <p>{address}</p>
    <p className="flex gap-4 mt-1">
      {phone && <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer" className="link">WhatsApp</a>}
      {user && <Link to={`/chat/${user.id}`} className="link">Chat</Link>}
      <a href={`https://www.google.com/maps/search/?${new URLSearchParams({ api: 1, query: address })}`} target="_blank" rel="noreferrer" className="link">Peta</a>
    </p>
  </div>
);

const FAIL = { label: 'Pengantaran gagal', danger: true, reason: 'Apa yang terjadi?', confirm: 'Pesanan masuk daftar bermasalah, lalu kamu putuskan dibatalkan atau diselesaikan. Kalau pembeli hanya sedang tidak di tempat, coba antar lagi nanti.' };

const Job = ({ job, onChanged }) => {
  const { attempt, showToast } = useApp();
  const fileInput = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failing, setFailing] = useState(false);
  const carrying = job.status === 'shipped';

  const run = async (action, extra, message) => {
    setFailing(false);
    setBusy(true);
    await attempt(() => api.put(`/orders/${job.id}/action`, { action, ...extra }), message);
    setBusy(false);
    onChanged();
  };
  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      setPhoto(await compressImage(file));
    } catch {
      showToast('Foto tidak bisa dibaca. Pakai JPG, PNG, atau WebP.');
    }
  };

  return (
    <li className="card p-4 md:p-5">
      <div className="flex justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/orders/${job.id}`} className="font-semibold hover:underline wrap-anywhere">{job.items.map(i => `${i.name} (${i.qty})`).join(', ')}</Link>
          <p className="text-sm text-muted">{job.courier_zone} · lunas {formatDateTime(job.payment_updated_at)}</p>
        </div>
        <p className="price text-lg shrink-0">{rupiah(job.courier_fee)}</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-4 mt-4">
        <Stop label="Jemput di" user={job.seller} phone={job.seller?.phone} address={job.pickup_address} />
        <Stop label="Antar ke" user={job.buyer} phone={job.buyer_phone} address={job.shipping_address} />
      </div>
      {job.note && <p className="text-sm mt-3 wrap-anywhere"><span className="text-muted">Catatan pembeli:</span> {job.note}</p>}
      {photo && <img src={photo} alt="Foto serah terima" className="max-h-56 rounded-lg border border-line mt-4" />}
      <div className="flex flex-wrap justify-end gap-2 mt-4">
        <button disabled={busy} onClick={() => setFailing(true)} className="btn-danger">Gagal</button>
        {!carrying && <button disabled={busy} onClick={() => run('pickup', {}, 'Barang dijemput')} className="btn-primary">Sudah dijemput</button>}
        {carrying && <button disabled={busy} onClick={() => fileInput.current.click()} className={photo ? 'btn-outline' : 'btn-primary'}>{photo ? 'Ganti foto' : 'Foto serah terima'}</button>}
        {photo && <button disabled={busy} onClick={() => run('drop', { proof: photo }, 'Pengantaran selesai')} className="btn-primary">{busy ? 'Mengirim...' : `Sampai, ${rupiah(job.courier_fee)} diterima`}</button>}
        <input ref={fileInput} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
      </div>
      {failing && <ActionModal item={FAIL} onSubmit={reason => run('courier_fail', { reason }, 'Pesanan ditandai bermasalah')} onClose={() => setFailing(false)} />}
    </li>
  );
};

const Settings = ({ settings, onSaved }) => {
  const { attempt } = useApp();
  const [note, setNote] = useState(settings.note || '');
  const [zones, setZones] = useState(() => settings.zones.map((z, i) => ({ key: i, name: z.name, fee: String(z.fee) })));
  const [busy, setBusy] = useState(false);
  const change = (key, field, value) => setZones(list => list.map(z => (z.key === key ? { ...z, [field]: value } : z)));
  const add = () => setZones(list => [...list, { key: Math.max(-1, ...list.map(z => z.key)) + 1, name: '', fee: '' }]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    if (await attempt(() => api.put('/courier', { note, zones: zones.map(z => ({ name: z.name, fee: Number(z.fee) })) }), 'Tarif disimpan')) onSaved();
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="card p-5 space-y-4">
      <fieldset>
        <legend className="label">Zona dan tarif</legend>
        <ul className="space-y-4 sm:space-y-2">
          {zones.map((z, i) => (
            <li key={z.key} className="flex flex-wrap sm:flex-nowrap gap-2">
              <input required maxLength={60} value={z.name} onChange={e => change(z.key, 'name', e.target.value)} className="input sm:flex-1 sm:min-w-0" aria-label={`Nama zona ${i + 1}`} />
              <div className="w-28 shrink-0"><PriceInput required maxDigits={7} value={z.fee} onChange={fee => change(z.key, 'fee', fee)} aria-label={`Tarif zona ${i + 1}`} /></div>
              <button type="button" disabled={zones.length === 1} onClick={() => setZones(list => list.filter(x => x.key !== z.key))} className="btn-icon shrink-0 hover:text-red-700" aria-label={`Hapus zona ${i + 1}`}><i className="fa-solid fa-trash-can" aria-hidden="true"></i></button>
            </li>
          ))}
        </ul>
        {zones.length < 20 && <button type="button" onClick={add} className="link text-sm min-h-11">Tambah zona</button>}
      </fieldset>
      <div>
        <label htmlFor="courier-note" className="label">Keterangan untuk pembeli</label>
        <input id="courier-note" maxLength={200} value={note} onChange={e => setNote(e.target.value)} className="input" placeholder="Jadwal antar dan batas ukuran barang" />
      </div>
      <button disabled={busy} className="btn-primary">{busy ? 'Menyimpan...' : 'Simpan'}</button>
    </form>
  );
};

const Courier = () => {
  const { attempt } = useApp();
  const work = useFetch('/courier/jobs');
  const settings = useFetch('/courier');
  const reload = () => { work.reload(); settings.reload(); };
  if (work.loading || settings.loading) return <Loading text="Memuat antaran..." />;
  if (work.error || settings.error) return <div className="page"><LoadError message={work.error || settings.error} onRetry={reload} /></div>;

  const { jobs, stats } = work.data;
  const open = settings.data.is_open;
  const toggle = async () => {
    if (await attempt(() => api.put('/courier', { is_open: !open }), open ? 'Kurir ditutup' : 'Kurir dibuka')) settings.reload();
  };
  const groups = [['Perlu dijemput', jobs.filter(j => j.status === 'processed')], ['Sedang dibawa', jobs.filter(j => j.status === 'shipped')]];

  return (
    <div className="page max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Kurir</h1>
          <p className="text-sm text-muted mt-1">
            Hari ini {stats.today_count} antaran, {rupiah(stats.today_fee)}. Bulan ini {stats.month_count} antaran, {rupiah(stats.month_fee)}.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={open ? 'badge-green' : 'badge-gray'}>{open ? 'Buka' : 'Tutup'}</span>
          <button onClick={toggle} className={open ? 'btn-outline' : 'btn-primary'}>{open ? 'Tutup kurir' : 'Buka kurir'}</button>
        </div>
      </div>
      {groups.map(([title, list]) => (
        <section key={title} className="mt-8">
          <h2 className="section-title mb-4">{title} ({list.length})</h2>
          {list.length > 0 ? <ul className="space-y-4">{list.map(j => <Job key={j.id} job={j} onChanged={work.reload} />)}</ul>
            : <p className="card p-6 text-sm text-muted text-center">{title === 'Perlu dijemput' ? 'Belum ada. Pesanan muncul di sini setelah penjual mengonfirmasi pembayaran.' : 'Tidak ada barang yang sedang kamu bawa.'}</p>}
        </section>
      ))}
      <section className="mt-10">
        <h2 className="section-title mb-4">Pengaturan</h2>
        <Settings settings={settings.data} onSaved={settings.reload} />
      </section>
    </div>
  );
};

export default Courier;
