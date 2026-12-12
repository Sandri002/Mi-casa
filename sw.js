// Guarda la app para que abra rápido y sin cobertura. Cambia la versión al actualizar.
const V = "micasa-v3";
const SHELL = ["./", "index.html", "styles.css", "app.js", "compra.js", "precios.js", "config.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.hostname.endsWith("supabase.co")) return;
  // Solo la propia app, la librería y las fuentes; los datos (luz, tiempo) van siempre a la red
  const propio = url.origin === location.origin || url.hostname.includes("jsdelivr") || url.hostname.includes("fonts.");
  if (!propio) return;
  // Red primero (para recibir actualizaciones); caché si no hay conexión
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request))
  );
});
