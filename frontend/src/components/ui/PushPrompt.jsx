import { useState } from 'react';
import { useApp } from '../../context/useApp';
import { disablePush, enablePush, needsHomeScreen, pushEnabled, pushSupported } from '../../push';

const BLOCKED = 'Notifikasi diblokir di browser ini. Buka pengaturan situs lewat ikon di sebelah alamat website, izinkan notifikasi, lalu muat ulang halaman.';

/** Ajakan menyalakan notifikasi HP/laptop. manage: tetap tampil saat sudah menyala, supaya bisa dimatikan */
const PushPrompt = ({ text, manage = false, className = '' }) => {
  const { currentUser, showToast } = useApp();
  const [on, setOn] = useState(() => pushEnabled(currentUser.id));
  const [blocked, setBlocked] = useState(() => pushSupported && Notification.permission === 'denied');
  const [busy, setBusy] = useState(false);

  if ((on || blocked || !pushSupported) && !manage && !needsHomeScreen) return null;

  const toggle = async () => {
    setBusy(true);
    try {
      if (on) {
        await disablePush(currentUser.id);
        setOn(false);
      } else {
        const permission = await enablePush(currentUser.id);
        setOn(permission === 'granted');
        setBlocked(permission === 'denied');
        if (permission === 'granted') showToast('Notifikasi menyala di perangkat ini');
      }
    } catch (err) {
      console.error(err);
      showToast('Layanan notifikasi browsermu belum merespons. Coba lagi sebentar lagi.');
    } finally {
      setBusy(false);
    }
  };

  const message = needsHomeScreen ? 'Di iPhone, tekan tombol Bagikan lalu "Tambah ke Layar Utama". Buka Veteran Store dari sana untuk menyalakan notifikasi.'
    : !pushSupported ? 'Browser ini tidak mendukung notifikasi. Coba Chrome, Edge, atau Firefox terbaru.'
    : blocked ? BLOCKED
    : on ? 'Notifikasi menyala di perangkat ini.' : text;

  return (
    <div className={`card p-4 text-sm flex flex-wrap items-center gap-3 ${className}`}>
      <p className="flex-1 min-w-52">{message}</p>
      {pushSupported && !blocked && (
        <button onClick={toggle} disabled={busy} className={on ? 'btn-outline' : 'btn-primary'}>{on ? 'Matikan' : busy ? 'Menyalakan...' : 'Nyalakan notifikasi'}</button>
      )}
    </div>
  );
};

export default PushPrompt;
