/* Offline helper for the Work Radar phone app. The app's own files are kept so it opens without a connection;
   the AI brief helper (/api/...) always goes to the network and is never stored. */
var CACHE = "work-radar-v4";
var FILES = ["./", "index.html", "css/style.css", "js/data.js", "js/rules.js", "js/summary.js", "js/app.js", "manifest.webmanifest",
  "assets/skillnavora-logo.svg", "assets/icon-192.png", "assets/icon-512.png",
  "assets/banners/feed.jpg", "assets/banners/handoffs.jpg", "assets/banners/team.jpg", "assets/banners/brief.jpg", "assets/banners/reports.jpg"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.pathname.indexOf("/api/") >= 0 || url.origin !== location.origin) return;
  /* Network first so a new version shows up at once; the stored copy is the fallback when offline. */
  e.respondWith(fetch(e.request).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(e.request).then(function (hit) { return hit || caches.match("index.html"); });
  }));
});
