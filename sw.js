/* تِبيان v237 — © 2026 Moamen Hasib — جميع الحقوق محفوظة. يُمنع النسخ أو إعادة التوزيع دون إذن كتابي. */
const CACHE = 'tibyan-v237';
const FILES = ['./', 'index.html', 'student.html', 'stories.html', 'games.html', 'card.html', 'kawaii.js', 'icons.js', 'student.webmanifest', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'fonts/Cairo-Bold.woff', 'fonts/Cairo-ExtraBold.woff',
  'fonts/Tajawal-Regular.woff', 'fonts/Tajawal-Medium.woff', 'fonts/Tajawal-Bold.woff', 'fonts/Tajawal-ExtraBold.woff',
  'fonts/Amiri-Bold.woff'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.indexOf('tibyan-audio') !== 0).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const h = new URL(e.request.url);
  if (h.origin !== location.origin && !/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(h.hostname)) return;
  // الصفحة الرئيسية: الشبكة أولًا عشان التحديثات تظهر فورًا، والكاش للعمل بدون إنترنت
  const isPage = e.request.mode === 'navigate' || h.pathname.endsWith('/') || h.pathname.endsWith('index.html');
  if (isPage) {
    /* v160: الشبكة أولًا لكن بمهلة 1.2 ثانية — لو النت بطيء نفتح فورًا من النسخة المخزّنة ويكمل التحديث في الخلفية (كان ينتظر التنزيل كاملًا في كل فتح) */
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const netP = fetch(e.request).then(res => { if (res && res.ok) cache.put(e.request, res.clone()); return res; });
      netP.catch(() => {});
      const hit = (await caches.match(e.request, { ignoreSearch: true })) || (await caches.match('index.html'));
      if (!hit) return netP;
      try {
        const res = await Promise.race([netP, new Promise(r => setTimeout(() => r(null), 1200))]);
        if (res) return res;
      } catch (err) {}
      /* v237: لو فتحنا من النسخة المخزّنة بسبب بطء النت، نقارنها بالنسخة الجديدة بعد وصولها ونبلّغ الصفحة تعرض زر «تحديث الآن» بدل ما يفضل الشكل القديم من غير ما حد يعرف */
      const hitCopy = hit.clone();
      try {
        e.waitUntil(netP.then(async fresh => {
          if (!fresh) return;
          const [a, b] = await Promise.all([hitCopy.text(), fresh.clone().text()]);
          if (a === b) return;
          const cs = await self.clients.matchAll({ type: 'window' });
          cs.forEach(c => c.postMessage({ type: 'tb-fresh' }));
        }).catch(() => {}));
      } catch (err) {}
      return hit;
    })());
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(res => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
