// Service Worker — FichaRx · Manual de medicamentos FO-SF-20
// <build:assets> — generado por scripts/build_sw.py; no editar a mano
const CACHE_NAME = 'fichaRx-4e2899b0e3';
const ASSETS = [
  './',
  'index.html',
  'dataset_final.json',
  'manifest.webmanifest',
  'css/styles.css',
  'img/RxLogo.png',
  'js/app.js',
  'js/application/BusquedaService.js',
  'js/application/commands/AbrirFichaCommand.js',
  'js/application/commands/BuscarCommand.js',
  'js/application/commands/CerrarFichaCommand.js',
  'js/domain/Categorias.js',
  'js/domain/Medicamento.js',
  'js/infrastructure/JsonMedicamentosRepository.js',
  'js/infrastructure/LocalStorageHistorialRepo.js',
  'js/presentation/AppController.js',
  'js/presentation/FichaBuilder.js',
  'js/presentation/FichaView.js',
  'js/presentation/ResultadosRenderer.js',
  'js/presentation/SectionFactory.js',
  'js/presentation/dom.js',
  'js/presentation/sections/AltoRiesgoSection.js',
  'js/presentation/sections/ClinicoSection.js',
  'js/presentation/sections/FuentesSection.js',
  'js/presentation/sections/HorarioVoSection.js',
  'js/presentation/sections/MultidosisSection.js',
  'js/presentation/sections/PacienteSection.js',
  'js/presentation/sections/PresentacionesSection.js',
  'js/presentation/sections/SectionRenderer.js',
  'js/presentation/sections/UciUceSection.js',
  'js/utils/html.js',
  'js/utils/normalizer.js',
];
// </build:assets>

// En redes lentas o intermitentes no se espera indefinidamente: pasado el plazo se usa la caché.
const RED_TIMEOUT_MS = 4000;
function conTimeout(request, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return fetch(request, { signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

globalThis.addEventListener('install', (event) => {
  // Un asset caído no aborta la instalación. skipWaiting activa la versión nueva de inmediato:
  // sin él, una pestaña con código viejo en caché seguiría leyendo datos nuevos y fallaría.
  // La app ya no recarga la página sola; la versión nueva se ve en la siguiente carga.
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(ASSETS.map((a) => cache.add(a)))
    )
  );
  globalThis.skipWaiting();
});

globalThis.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  globalThis.clients.claim();
});

globalThis.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isNavigation = event.request.mode === 'navigate';
  const isData = url.pathname.endsWith('.json');

  const guardar = (req, res) => {
    // Solo se cachean respuestas correctas; un 404/500 no debe quedar guardado
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE_NAME).then((c) => c.put(req, copy));
    }
    return res;
  };

  if (isNavigation || isData) {
    // Network First: contenido fresco; cae a caché solo sin red.
    event.respondWith(
      conTimeout(event.request, RED_TIMEOUT_MS)
        .then((res) => guardar(event.request, res))
        .catch(() =>
          caches.match(event.request).then(
            (cached) => cached ?? (isNavigation ? caches.match('index.html') : Response.error())
          )
        )
    );
  } else {
    // Cache First para assets estáticos (CSS, JS, imágenes).
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ??
          fetch(event.request)
            .then((res) => guardar(event.request, res))
            .catch(() => Response.error())
      )
    );
  }
});
