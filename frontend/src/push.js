import api from './api/axios';

// Notifikasi HP/laptop lewat Web Push. Pilihan pengguna diingat per akun di browser ini.
export const pushSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// iPhone/iPad hanya mendukung push setelah website ditambahkan ke Layar Utama
export const needsHomeScreen = !pushSupported && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

const flag = (userId) => `push:${userId}`;
const currentSubscription = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();

// Pendaftaran ke layanan push browser kadang tidak pernah selesai (jaringan memblokir, browser baru dipasang)
const withTimeout = (promise, ms = 30_000) => {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Layanan notifikasi browser tidak merespons')), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

const connect = async () => {
  const { data } = await api.get('/push/key');
  if (!data.key) throw new Error('Notifikasi belum disiapkan di server.');
  await navigator.serviceWorker.register('/sw.js');
  const { pushManager } = await navigator.serviceWorker.ready;
  const options = { userVisibleOnly: true, applicationServerKey: data.key };
  let subscription;
  try {
    subscription = await withTimeout(pushManager.subscribe(options));
  } catch (err) {
    if (err.name !== 'InvalidStateError') throw err; // kunci server berganti: buat langganan baru
    await (await pushManager.getSubscription())?.unsubscribe();
    subscription = await withTimeout(pushManager.subscribe(options));
  }
  await api.post('/push', subscription.toJSON());
};

export const pushEnabled = (userId) => pushSupported && Notification.permission === 'granted' && localStorage.getItem(flag(userId)) === 'on';

/** Harus dipanggil dari klik pengguna. Hasil: 'granted' | 'denied' | 'default' */
export const enablePush = async (userId) => {
  const permission = await Notification.requestPermission();
  if (permission === 'granted') {
    await connect();
    localStorage.setItem(flag(userId), 'on');
  }
  return permission;
};

export const syncPush = async (userId) => {
  if (pushEnabled(userId)) await connect();
};

/** Putuskan browser ini dari akun, pilihan pengguna tetap diingat */
export const disconnectPush = async () => {
  if (!pushSupported) return;
  const subscription = await currentSubscription();
  if (!subscription) return;
  await subscription.unsubscribe();
  await api.delete('/push', { data: { endpoint: subscription.endpoint } });
};

export const disablePush = async (userId) => {
  localStorage.removeItem(flag(userId));
  await disconnectPush();
};
