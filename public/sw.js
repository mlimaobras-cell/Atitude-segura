// Service worker do Atitude Segura. Nunca guarda páginas nem dados de pessoas no aparelho:
// só a tela de "sem conexão" e os arquivos visuais do aplicativo.
const CACHE = "atitude-v1";
const BASE = ["/offline", "/icone-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  if (request.mode === "navigate") {
    e.respondWith(fetch(request).catch(() => caches.match("/offline")));
  } else if (new URL(request.url).origin === location.origin && request.url.includes("/_next/static/")) {
    e.respondWith(
      caches.match(request).then((r) => r || fetch(request).then((n) => {
        if (n.ok) { const copia = n.clone(); caches.open(CACHE).then((c) => c.put(request, copia)); }
        return n;
      })),
    );
  }
});
self.addEventListener("push", (e) => {
  const n = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification(n.titulo ?? "Atitude Segura", {
    body: n.corpo, icon: "/icone-192.png", badge: "/icone-192.png", data: { link: n.link ?? "/notificacoes" }, tag: n.link,
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const destino = new URL(e.notification.data.link, location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((js) => (js[0] ? js[0].focus().then((j) => j.navigate(destino)) : self.clients.openWindow(destino))));
});
