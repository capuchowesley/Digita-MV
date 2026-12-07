/* Service worker do DigitaHinos (PWA).
   Ao publicar uma versão nova, mude VERSION para forçar a atualização nos aparelhos. */
const VERSION = 'v1';
const CORE = 'dh-core-' + VERSION, RUN = 'dh-run-' + VERSION;
const CORE_FILES = ['./', 'index.html', 'corrigir.html', 'montserrat-700.woff2', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'hinos/index.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CORE).then(c => c.addAll(CORE_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CORE && k !== RUN).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  const html = r.mode === 'navigate' || u.pathname.endsWith('.html') || u.pathname.endsWith('/');
  e.respondWith((async () => {
    const hit = await caches.match(r, { ignoreSearch: true });
    if (html) {   // páginas: tenta a internet primeiro (pega atualização) e cai no guardado se estiver offline
      try { const n = await fetch(r); if (n.ok) (await caches.open(RUN)).put(r, n.clone()); return n; }
      catch (_) { if (hit) return hit; throw _; }
    }
    if (hit) return hit;   // sons, hinos, scripts: o guardado primeiro (rápido e offline)
    const n = await fetch(r);
    if (n.ok) (await caches.open(RUN)).put(r, n.clone());
    return n;
  })());
});
// "Baixar tudo para usar offline": guarda cada arquivo de offline-list.json e avisa o andamento
self.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'cache-all') return;
  const src = e.source;
  e.waitUntil((async () => {
    const list = await (await fetch('offline-list.json', { cache: 'no-cache' })).json();
    const c = await caches.open(RUN); let done = 0, fail = 0; const q = list.slice();
    const say = (fim) => src && src.postMessage({ type: 'cache-progress', done, fail, total: list.length, fim });
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (q.length) {
        const f = q.shift();
        try { if (!(await c.match(f))) { const r = await fetch(f); if (!r.ok) throw 0; await c.put(f, r); } } catch (_) { fail++; }
        done++; if (done % 10 === 0) say(false);
      }
    }));
    say(true);
  })());
});
