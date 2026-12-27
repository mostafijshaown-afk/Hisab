/* sw.js v4: online = always the newest page; offline = the last saved page. */
const C = "hisab-v4";
self.addEventListener("install", function(e){ self.skipWaiting(); });
self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys()
      .then(function(ks){ return Promise.all(ks.filter(function(k){ return k !== C; }).map(function(k){ return caches.delete(k); })); })
      .then(function(){ return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function(e){
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (/firestore\.googleapis\.com|identitytoolkit|securetoken|firebaseinstallations|emailjs|api\.telegram/.test(u.hostname) || u.pathname.startsWith("/api/")) return;
  e.respondWith((async function(){
    const cache = await caches.open(C);
    try {
      const res = await fetch(r);
      if (res && res.status === 200) cache.put(r, res.clone()).catch(function(){});
      return res;
    } catch (err) {
      const saved = await cache.match(r);
      if (saved) return saved;
      throw err;
    }
  })());
});
