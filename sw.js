const C = 'budget-v2';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg'];
const ICONS = 'https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css';

async function saveIcons(c) {
  const r = await fetch(ICONS, { mode: 'cors' });
  if (!r.ok) return;
  const css = await r.clone().text();
  await c.put(ICONS, r);
  const m = css.match(/url\(["']?([^"')]+\.woff2[^"')]*)/);
  if (m) await c.add(new Request(new URL(m[1], ICONS).href, { mode: 'cors' }));
}
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(C);
    await c.addAll(FILES);
    await saveIcons(c).catch(() => {});
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const k = await caches.keys();
    await Promise.all(k.filter(x => x.startsWith('budget-') && x !== C).map(x => caches.delete(x)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const u = e.request.url;
  const mine = u.startsWith(self.registration.scope);
  if (e.request.method !== 'GET' || (!mine && !u.startsWith('https://cdn.jsdelivr.net/'))) return;
  const net = fetch(e.request).then(async r => {
    if (r.ok) { const copy = r.clone(); const c = await caches.open(C); await c.put(e.request, copy); }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(caches.open(C).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || net));
});
