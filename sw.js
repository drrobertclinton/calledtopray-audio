// Called to Pray service worker.
// Caches the app shell only. Audio (.mp3) is never pre-cached; it streams from the site.
// Bible text files are cached as they are opened so recently read books work offline.
const VERSION = 'ctp-v1.1.0';
const BIBLE_CACHE = 'ctp-bible-v1'; // stays the same across version bumps so downloaded books are kept
const SHELL = [
  './', './index.html', './manifest.json', './css/app.css',
  './js/app.js', './js/util.js', './js/store.js', './js/bible.js', './js/audio.js', './js/speech.js', './js/content.js', './js/qr.js', './js/feedback.js', './js/install.js',
  './js/views/today.js', './js/views/pray.js', './js/views/groups.js', './js/views/listen.js', './js/views/me.js', './js/views/onboarding.js', './js/views/kids.js', './js/kids-content.js',
  './data/books.json', './data/audio_index.json', './data/topics.json',
  './fonts/inter-latin.woff2', './fonts/cormorant-garamond-latin.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/favicon.svg', './icons/apple-touch-icon.png',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    // one-time: carry books already downloaded under an old versioned bible cache into the permanent one
    const bible = await caches.open(BIBLE_CACHE);
    for (const k of keys.filter(k => /^ctp-.*-bible$/.test(k))) {
      const old = await caches.open(k);
      for (const r of await old.keys()) { if (!(await bible.match(r))) { const res = await old.match(r); if (res) await bible.put(r, res); } }
    }
    await Promise.all(keys.filter(k => k !== VERSION && k !== BIBLE_CACHE && k.startsWith('ctp-')).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            // Firebase, fonts: browser handles
  if (/\.(mp3|m4a|wav)$/i.test(url.pathname) || req.headers.has('range')) return; // stream audio
  const isBible = url.pathname.includes('/data/bible/');
  if (isBible) {
    // cache-first, fill on demand
    e.respondWith(caches.open(BIBLE_CACHE).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res;
    }));
    return;
  }
  // App shell: stale-while-revalidate. Serve the cached copy right away and refresh it in the background.
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req);
    const net = fetch(req).then(res => { if (res.ok && res.type === 'basic') cache.put(req, res.clone()); return res; });
    if (hit) { net.catch(() => {}); e.waitUntil(net.catch(() => {})); return hit; }
    try { return await net; }
    catch { return (req.mode === 'navigate' ? await cache.match('./index.html') : null) || Response.error(); }
  })());
});
