/* sw.js v3 — নেট ধীর হলেও অ্যাপ দ্রুত খোলার জন্য
   আগে একবার খোলা থাকলে পরের বার ২.৫ সেকেন্ডের বেশি নেটের জন্য অপেক্ষা করে না, সেভ করা কপি থেকে খুলে দেয়। */
const C = "hisab-v3";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  // ডাটাবেস, লগইন, API আর ইমেইলের অনুরোধে হাত দেব না
  if (/firestore\.googleapis\.com|identitytoolkit|securetoken|firebaseinstallations|emailjs|api\.telegram/.test(u.hostname) ||
      u.pathname.startsWith("/api/")) return;
  e.respondWith((async () => {
    const cache = await caches.open(C);
    const hit = await cache.match(r);
    const net = fetch(r).then(res => {
      if (res && (res.status === 200 || res.type === "opaque")) cache.put(r, res.clone()).catch(() => {});
      return res;
    });
    if (!hit) return net;                     // প্রথমবার: নেট থেকেই আনব
    net.catch(() => {});                      // পটভূমিতে নতুন কপি এনে রাখবে
    return Promise.race([
      net.catch(() => hit),                   // নেট ব্যর্থ হলে সেভ করা কপি
      new Promise(ok => setTimeout(() => ok(hit), 2500))  // ২.৫ সেকেন্ডে নেট না এলে সেভ করা কপি
    ]);
  })());
});
