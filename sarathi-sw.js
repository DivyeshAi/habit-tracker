// Lets the Kaizen app show notifications on Android. It does not cache or change any files.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(self.registration.scope) === 0) { list[i].postMessage('sarathi'); return list[i].focus(); }
    }
    return self.clients.openWindow('./index.html#sarathi');
  }));
});
