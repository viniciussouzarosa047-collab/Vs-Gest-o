// Service worker: deixa o app abrir rápido e funcionar sem internet.
const V = 'vs-gestao-v2';
const SHELL = ['./', './index.html', './app.js', './config.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const guardar = res => { if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; };

  // Arquivos do próprio app: tenta a rede (pega atualizações), senão usa o que está salvo.
  if (u.origin === location.origin) {
    e.respondWith(fetch(r, { cache: 'no-store' }).then(guardar).catch(() => caches.match(r).then(m => m || caches.match('./index.html'))));
    return;
  }
  // Biblioteca do Firebase e fontes: usa o que está salvo, senão baixa e guarda.
  if (u.hostname === 'www.gstatic.com' || u.hostname === 'fonts.gstatic.com' || u.hostname === 'fonts.googleapis.com') {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(guardar)));
  }
  // O resto (o banco de dados do Firebase) passa direto.
});
