/* GS Concretos · Laboratorio — funcionamiento sin internet.
   Con conexión baja siempre la versión nueva; sin conexión usa la última guardada. */
var C = "gs-lab-v1";
var HOME = new URL("index.html", self.registration.scope).href;
self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(fetch(HOME, { cache: "no-store" }).then(function (r) { return r.ok ? caches.open(C).then(function (c) { return c.put(HOME, r); }) : null; }).catch(function () {}));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.origin !== location.origin || u.pathname.slice(-6) === "/sw.js") return;
  var isHome = r.mode === "navigate" || u.pathname === "/" || /\/index\.html$/.test(u.pathname);
  var key = isHome ? HOME : u.origin + u.pathname;
  e.respondWith(
    new Promise(function (ok, no) {
      var done = false, t = setTimeout(function () { if (!done) caches.match(key).then(function (m) { if (m) { done = true; ok(m); } }); }, 6000);
      fetch(r, { cache: "no-store" }).then(function (res) {
        if (done) { if (res && res.ok) caches.open(C).then(function (c) { c.put(key, res.clone()); }); return; }
        done = true; clearTimeout(t);
        if (res && res.ok) { var cp = res.clone(); caches.open(C).then(function (c) { c.put(key, cp); }); }
        ok(res);
      }, function () {
        clearTimeout(t);
        if (done) return;
        caches.match(key).then(function (m) { done = true; m ? ok(m) : (isHome ? caches.match(HOME).then(function (h) { h ? ok(h) : no(new Error("offline")); }) : no(new Error("offline"))); });
      });
    })
  );
});
