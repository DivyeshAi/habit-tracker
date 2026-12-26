// Kaizen service worker: opens the app without internet, and handles notification taps.
var CACHE = 'kaizen-shell-v3';
var SHELL = ['./', './index.html', './icon.png.jpg',
  'https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-compat.js'];
function keep(cache, url) {
  return fetch(url, { mode: url.indexOf('http') === 0 ? 'cors' : 'same-origin', cache: 'reload' })
    .then(function (res) { if (res.ok) return cache.put(url, res); }).catch(function () {});
}
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(SHELL.map(function (u) { return keep(c, u); })); }));
});
self.addEventListener('activate', function (e) {
  // Only Kaizen's own old caches: other apps on the same site keep theirs.
  e.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (n) { return n.indexOf('kaizen-') === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var library = (url.hostname === 'www.gstatic.com' && url.pathname.indexOf('/firebasejs/') === 0) || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (library) {
    // Versioned files that never change: saved copy first.
    e.respondWith(caches.match(req.url).then(function (hit) {
      return hit || fetch(req.url, { mode: 'cors' }).then(function (res) {
        if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req.url, copy); }); }
        return res;
      });
    }));
    return;
  }
  if (url.origin !== self.location.origin) return; // Gemini and cloud data always go straight to the network.
  // Your own files: newest from the network, the saved copy when offline or very slow.
  var saved = function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined); });
  };
  var net = fetch(req).then(function (res) {
    if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  });
  var slow = new Promise(function (ok) { setTimeout(function () { saved().then(function (hit) { if (hit) ok(hit); }); }, 4000); });
  e.respondWith(Promise.race([net, slow]).catch(function () { return saved().then(function (hit) { return hit || Response.error(); }); }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(self.registration.scope) === 0) { list[i].postMessage('sarathi'); return list[i].focus(); }
    }
    return self.clients.openWindow('./index.html#sarathi');
  }));
});
