/* Service worker: la app funciona sin internet. Sube VERSION cuando cambies archivos. */
const VERSION = 'pos-v21';
const SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "css/base.css",
  "css/calculator.css",
  "css/components.css",
  "css/dashboard.css",
  "css/mobile.css",
  "css/modals.css",
  "css/sales.css",
  "css/theme.css",
  "css/bonito.css",
  "css/oscuro.css",
  "js/dialogo.js",
  "js/admin.js",
  "js/backup.js",
  "js/chat.js",
  "js/sync.js",
  "js/editar.js",
  "js/aviso.js",
  "js/cierre.js",
  "js/photo.js",
  "js/calculator.js",
  "js/config.js",
  "js/expenses.js",
  "js/main.js",
  "js/menu.js",
  "js/nav.js",
  "js/orders.js",
  "js/pwa.js",
  "js/qr.js",
  "js/report.js",
  "js/sales.js",
  "js/ui.js",
  "assets/img/3L.webp",
  "assets/img/Refresco2L.webp",
  "assets/img/cerveza.jpg",
  "assets/img/chicha.jpg",
  "assets/img/chichaMorada.webp",
  "assets/img/chicharron.jpg",
  "assets/img/chorizo.jpg",
  "assets/img/escabeche.jpg",
  "assets/img/fondoWEB.avif",
  "assets/img/fondo.jpg",
  "assets/img/fricase.webp",
  "assets/img/qr_pago.png",
  "assets/sounds/error.mp3",
  "assets/sounds/ok.mp3"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const host = new URL(req.url).hostname;
  // La API de Google (ventas, menú, reporte) siempre va por red, nunca desde caché
  if (host.endsWith('firebaseio.com') || host.endsWith('firebasedatabase.app') || host.endsWith('google.com') || host.endsWith('googleusercontent.com')) return;

  // Páginas: red primero (para recibir actualizaciones), caché si no hay internet
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put('index.html', cp)); return r; })
        .catch(() => caches.match('index.html'))
    );
    return;
  }
  if (/\.(js|css)$/.test(new URL(req.url).pathname)) {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req)));
    return;
  }
  // Resto (css, js, imágenes, Chart.js): caché primero y se refresca en segundo plano
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(r => {
        if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
