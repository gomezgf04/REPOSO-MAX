const CACHE = 'reposo-v10';
const CORE = ['./', './index.html'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(CORE).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.location.origin)) return;
  e.respondWith(
    new Promise(res => {
      let done = false;
      const t = setTimeout(() => {
        caches.match(r).then(c => { if (c && !done) { done = true; res(c); } });
      }, 4000);
      fetch(r).then(net => {
        clearTimeout(t);
        if (net && net.ok) {
          const cl = net.clone();
          caches.open(CACHE).then(c => c.put(r, cl));
        }
        if (!done) { done = true; res(net); }
      }).catch(() => {
        clearTimeout(t);
        caches.match(r).then(c => {
          if (!done) {
            done = true;
            res(c || new Response('', { status: 504 }));
          }
        });
      });
    })
  );
});
