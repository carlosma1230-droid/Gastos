// Permite abrir la app sin internet. Con señal siempre usa la versión más nueva publicada.
// Solo guarda los archivos de la app; los datos del Excel nunca pasan por aquí.
const CACHE = "gastos-app";
const ARCHIVOS = ["./", "manifest.webmanifest", "icon-180.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const propio = e.request.mode === "navigate" || ARCHIVOS.some((a) => new URL(a, location.href).href === url.href);
  if (e.request.method !== "GET" || url.origin !== location.origin || !propio) return;
  // La página se guarda sin parámetros (el inicio de sesión vuelve con ?code=…)
  const clave = e.request.mode === "navigate" ? "./" : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const deRed = fetch(e.request).then((r) => { if (r.ok) cache.put(clave, r.clone()); return r; });
    const espera = new Promise((_, no) => setTimeout(() => no(new Error("lento")), 5000));
    try { return await Promise.race([deRed, espera]); }
    catch { deRed.catch(() => {}); return (await cache.match(clave)) || deRed; }
  })());
});
