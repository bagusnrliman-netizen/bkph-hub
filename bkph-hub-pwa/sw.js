/* BKPH-Hub — Service Worker
   Strategi:
   - Shell aplikasi, pustaka, font, ikon : di-precache + cache-first  → terbuka instan, juga saat offline
   - index.html / navigasi               : network-first (batas 3500 ms) → jatuh ke cache bila lambat/offline
   - config.js                           : network-first → perubahan URL backend langsung berlaku
   - Permintaan lintas-origin (API Apps Script): TIDAK disentuh & TIDAK pernah di-cache,
     sehingga data kegiatan tidak tersimpan di perangkat dan tidak bisa dibaca saat offline.
   Memperbarui aplikasi: ubah VERSION di bawah ini (atau jalankan stamp_version.py) lalu unggah ulang. */
const VERSION = '1.0.0';
const CACHE = 'bkph-hub-' + VERSION;
const NAV_TIMEOUT = 3500;
const PRECACHE = [
  "./",
  "fonts/dm-mono-400.woff2",
  "fonts/dm-mono-500.woff2",
  "fonts/fonts.css",
  "fonts/material-symbols-rounded.woff2",
  "fonts/plus-jakarta-sans-400.woff2",
  "fonts/plus-jakarta-sans-500.woff2",
  "fonts/plus-jakarta-sans-600.woff2",
  "fonts/plus-jakarta-sans-700.woff2",
  "fonts/plus-jakarta-sans-800.woff2",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/icon.svg",
  "index.html",
  "manifest.webmanifest",
  "vendor/bootstrap.bundle.min.js",
  "vendor/bootstrap.min.css",
  "vendor/chart.umd.min.js",
  "vendor/html2canvas.min.js",
  "vendor/jspdf.umd.min.js",
  "vendor/sweetalert2.all.min.js",
  "vendor/xlsx.full.min.js"
];
const INDEX_URL = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('bkph-hub-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });

async function networkFirst(req, keyUrl) {
  const cache = await caches.open(CACHE);
  // cache:'no-cache' = lewati cache HTTP hosting (mis. GitHub Pages ±10 menit) agar versi terbaru langsung terambil
  const net = fetch(req.mode === 'navigate' ? req.url : req, { cache: 'no-cache' }).then(res => { if (res && res.ok) cache.put(keyUrl || req, res.clone()); return res; });
  net.catch(() => {});
  try {
    return await Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), NAV_TIMEOUT))]);
  } catch (_) {
    const hit = await cache.match(keyUrl || req, { ignoreSearch: true });
    return hit || net;
  }
}
async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
  return res;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') return e.respondWith(networkFirst(req, INDEX_URL));
  if (url.pathname.endsWith('/config.js')) return e.respondWith(networkFirst(req));
  e.respondWith(cacheFirst(req));
});
