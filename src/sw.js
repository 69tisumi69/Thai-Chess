// เก็บเกมทั้งชุดไว้ในเครื่อง เล่นได้โดยไม่ต่อเน็ต (build.js เติมรายการไฟล์และเวอร์ชันให้)
const VERSION = 'makruk-/*HASH*/', FILES = /*FILES*/;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VERSION); await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('makruk-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    // มีเน็ตใช้หน้าล่าสุด เน็ตช้าเกิน 2.5 วินาทีหรือไม่มีเน็ตใช้หน้าที่เก็บไว้
    if (new URL(r.url).pathname.replace(/index\.html$/, '') !== new URL('./', location).pathname) return;
    e.respondWith((async () => {
      const saved = await caches.match('./'), net = fetch(r).then(x => { if (!x.ok) throw 0; return x; });
      if (!saved) return net;
      return Promise.race([net.catch(() => saved), new Promise(ok => setTimeout(() => ok(saved), 2500))]);
    })());
  } else e.respondWith(caches.match(r).then(x => x || fetch(r)));
});
