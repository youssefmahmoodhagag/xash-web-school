const CACHE_NAME = 'webxash-pwa-v5';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './filesystem_stdio.wasm',
  './libref_gles3compat.wasm',
  './xash.js',
  './xash.wasm'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const asset of ASSETS) {
        try {
          const res = await fetch(asset, { cache: 'no-cache' });
          if (res.ok) {
            await cache.put(asset, res);
          }
        } catch (_) {
          // تجاوز أي ملف ناقص حتى لا يتوقف الكاش
        }
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(async (cached) => {
      // الصفحة نفسها: من النت الأول عشان التحديثات توصل
      if (event.request.mode === 'navigate') cached = null;
      if (cached) return cached;
      try {
        const networkRes = await fetch(event.request);
        const url = new URL(event.request.url);
        if (networkRes.ok && (url.origin === self.location.origin || url.hostname === 'cdn.jsdelivr.net')) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(event.request, networkRes.clone());
        }
        return networkRes;
      } catch (_) {
        if (event.request.mode === 'navigate') {
          return (await caches.match(event.request)) || (await caches.match('./index.html')) || Response.error();
        }
        return Response.error();
      }
    })
  );
});
