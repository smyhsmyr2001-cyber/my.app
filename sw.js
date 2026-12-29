// غيّر رقم النسخة عند كل تحديث للتطبيق عشان الأجهزة تاخد الجديد
const VERSION = 'baraka-v4';
const SHELL = ['./', './index.html', './tailwind.css', './html2canvas.min.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  // لا نتدخل في Firebase أو أي طلب خارجي أو غير GET: التطبيق بيتعامل معاه بنفسه
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  // الصفحة نفسها: الشبكة أولاً (عشان التحديثات) ثم النسخة المحفوظة لو أوفلاين
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  // باقي الملفات: المحفوظ أولاً
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(req, copy));
      return res;
    }))
  );
});
