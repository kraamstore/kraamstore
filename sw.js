/* KRAAM STORE — service worker.
 * Hanya menyediakan halaman "Tidak ada internet". Produk, harga, foto, CSS, dan JS sengaja TIDAK disimpan
 * di sini, supaya pengunjung selalu mendapat versi terbaru setelah publikasi. Admin tidak disentuh. */
const CACHE = 'kraam-offline-{{VERSI}}';
const AKAR = new URL('./', self.location).pathname;
const OFFLINE = AKAR + 'offline.html';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(OFFLINE, { cache: 'reload' }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('kraam-offline-') && k !== CACHE) await caches.delete(k);
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate' || e.request.method !== 'GET') return;
  if (new URL(e.request.url).pathname.startsWith(AKAR + 'admin/')) return;
  e.respondWith((async () => {
    try { return (await e.preloadResponse) || (await fetch(e.request)); }
    catch (galat) { return (await caches.match(OFFLINE)) || Response.error(); }
  })());
});
