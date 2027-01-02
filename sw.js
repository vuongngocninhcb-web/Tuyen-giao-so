/* Tệp cài app (service worker) - Tuyên giáo số Cao Bằng.
   Có mạng: luôn lấy bản mới nhất. Mất mạng: mở bản đã lưu. Không lưu dữ liệu gọi máy chủ. */
const PREFIX = 'tgs-app-';
const CACHE = PREFIX + '2027-01-02-9h';
const CORE = ['./', './index.html', './app.js?v=9h', './app.css?v=9h', './config.js?v=9h', './qrcode.js', './manifest.webmanifest', './logo.png', './android-chrome-192x192.png', './android-chrome-512x512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? './index.html' : req, copy)); }
      return res;
    }).catch(() => caches.match(req.mode === 'navigate' ? './index.html' : req).then((r) => r || caches.match('./')))
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ds) => {
    for (const c of ds) { if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus(); }
    return self.clients.openWindow(self.registration.scope);
  }));
});
