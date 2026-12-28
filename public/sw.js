'use strict';
/* Vibzi service worker: Web Push notifications only (no caching, so
   the app always loads fresh). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { /* plain text */ }
  const title = data.title || 'Vibzi';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || 'Something new on Vibzi',
    icon: '/logo.svg',
    badge: '/logo.svg',
    tag: data.tag || 'vibzi',
    renotify: true,
    vibrate: [120, 60, 120],
    data: { url: data.url || '/' },
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = event.notification.data?.url || '/';
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      if ('focus' in client) { client.focus(); return; }
    }
    if (self.clients.openWindow) await self.clients.openWindow(url);
  })());
});
