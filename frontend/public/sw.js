// Service worker khusus notifikasi. Sengaja tidak menyimpan cache, jadi website selalu versi terbaru.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  const { title, body, link = '/', tag } = event.data?.json() ?? {};
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // Halamannya sedang dilihat: tetap ditampilkan (syarat browser), tetapi tanpa suara
    const viewing = windows.some(w => w.focused && new URL(w.url).pathname === link);
    await self.registration.showNotification(title || 'Veteran Store', {
      body, tag, renotify: !!tag && !viewing, silent: viewing, icon: '/icon-192.png', data: { link },
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.link || '/', self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window' });
    try {
      await open.navigate(url.href);
      await open.focus();
    } catch { // belum ada tab, atau tabnya tidak bisa diarahkan
      await self.clients.openWindow(url.href);
    }
  })());
});
