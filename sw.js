/* تِبيان v307 — © 2026 Moamen Hasib — جميع الحقوق محفوظة. يُمنع النسخ أو إعادة التوزيع دون إذن كتابي. */
const CACHE = 'tibyan-v351';
const FILES = ['./', 'index.html', 'student.html', 'stories.html', 'games.html', 'card.html', 'mobile.js', 'fix347.js','adhan-ui.js','kawaii.js', 'icons.js', 'ambience.js?v=347', 'scrollfx.js', 'glass.js', 'polish.css', 'balcony.css', 'app-core.js?v=347', 'balcony.js', 'student-glass.css', 'reminders.js', 'student.webmanifest', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'fonts/Cairo-Bold.woff', 'fonts/Cairo-ExtraBold.woff',
  'fonts/Tajawal-Regular.woff', 'fonts/Tajawal-Medium.woff', 'fonts/Tajawal-Bold.woff', 'fonts/Tajawal-ExtraBold.woff',
  'fonts/Amiri-Bold.woff', 'fonts/ArefRuqaa-Bold.woff'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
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
      /* v240: مهلة الشبكة 1.2 ثانية زي v235 (v236 رفعتها لـ 4 ثواني فكل صفحة كانت بتستنى لحد 4 ثواني لو النت بطيء فيبان إن التطبيق هنج) */
      try {
        const res = await Promise.race([netP, new Promise(r => setTimeout(() => r(null), 1200))]);
        if (res) return res;
      } catch (err) {}
      /* خدمنا النسخة المخزّنة لأن الشبكة بطيئة — لو النسخة الجديدة اختلفت (بالـ ETag/الحجم بدون قراءة الصفحة كلها) نبلّغ الصفحة تعرض بانر «تحديث» */
      try {
        const sig = r => r ? (r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length') || '') : '';
        const old = sig(hit);
        e.waitUntil(netP.then(async res => {
          if (!res || !res.ok || !old) return;
          if (sig(res) && sig(res) !== old) { const cs = await self.clients.matchAll(); cs.forEach(c => c.postMessage({ type: 'tb-updated' })); }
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

self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch (err) {} const n = d.notification || d.data || {};
  e.waitUntil(self.registration.showNotification(n.title || 'تِبيان', { body: n.body || 'سبحان الله وبحمده', icon: 'icon-192.png', tag: 'tb-dhikr', dir: 'rtl' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./'))); });
