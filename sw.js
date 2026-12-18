// Service worker: l'app funziona offline e si aggiorna quando tocchi "Aggiorna" nell'avviso.
// Le richieste a lichess.org non passano di qui.

// VERSION cambia a ogni modifica dell'app (la aggiorna dev/bump-version.py).
const VERSION = '33b6544645';
const SHELL = `scacchi-shell-${VERSION}`;
const FILES = ['./', './index.html', './app.css', './manifest.webmanifest', './js/app.js', './js/db.js', './js/lichess.js',
  './js/analysis.js', './js/board.js', './vendor/lib.js', './vendor/board.css',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })));
    const keys = await caches.keys();
    // Prima installazione (o passaggio dalla prima versione senza avviso): si attiva subito.
    // Altrimenti aspetta che l'utente tocchi "Aggiorna".
    if (!keys.some(k => k.startsWith('scacchi-shell-') && k !== SHELL)) await self.skipWaiting();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('scacchi-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

// App sempre dalla versione installata: coerente e disponibile offline. Le novità arrivano con un nuovo sw.js.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  const nav = e.request.mode === 'navigate';
  e.respondWith((async () => {
    const c = await caches.open(SHELL);
    const hit = await c.match(nav ? './index.html' : e.request, { ignoreSearch: nav });
    if (hit) return hit;
    try {
      const r = await fetch(e.request);
      if (r.ok && r.type === 'basic') c.put(e.request, r.clone());
      return r;
    } catch {
      return new Response('Offline', { status: 503 });
    }
  })());
});
