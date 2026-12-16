// Kinlingo service worker: shows notifications and opens the app when one is tapped.
// It caches nothing, so every visit loads the latest version.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let msg = { title: 'Kinlingo', body: 'Time for a few phrases?' };
  try { msg = { ...msg, ...e.data.json() }; } catch { /* plain text or empty */ }
  e.waitUntil(self.registration.showNotification(msg.title, {
    body: msg.body,
    tag: msg.tag || 'kinlingo',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    data: { url: msg.url || '#/today' },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL(self.registration.scope + (e.notification.data?.url || '#/today')).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.startsWith(self.registration.scope)) { await w.focus(); w.navigate(target); return; }
    }
    await self.clients.openWindow(target);
  })());
});
