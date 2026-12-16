// Único lugar que conoce los IDs de index.html: si cambia el HTML, se ajusta aquí.
const IDS = {
  search:          'search',
  headerSearch:    'header-search',
  headerSearchWrap:'header-search-wrap',
  results:         'results',
  ficha:           'ficha',
  fichaContent:    'ficha-content',
  fichaTitle:      'ficha-title',
  fichaSubtitle:   'ficha-subtitle',
  riesgoStrip:     'riesgo-strip',
  backBtn:         'back-btn',
  offlineBadge:    'offline-badge',
  datasetVersion:  'dataset-version',
};

// Resuelve todos los elementos una sola vez; si falta alguno falla con un mensaje claro
export function resolverDom(root = document) {
  const dom = {};
  for (const [nombre, id] of Object.entries(IDS)) {
    const el = root.getElementById(id);
    if (!el) throw new Error(`index.html no contiene el elemento #${id}`);
    dom[nombre] = el;
  }
  dom.tabNav    = root.querySelector('.tab-nav');
  dom.tabBotones = () => root.querySelectorAll('.tab-btn');
  dom.tabPaneles = () => root.querySelectorAll('.tab-panel');
  if (!dom.tabNav) throw new Error('index.html no contiene .tab-nav');
  return dom;
}
