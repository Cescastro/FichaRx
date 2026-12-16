// Composition Root: única responsabilidad — construir el grafo de dependencias y arrancar
import { JsonMedicamentosRepository }  from './infrastructure/JsonMedicamentosRepository.js';
import { LocalStorageHistorialRepo }   from './infrastructure/LocalStorageHistorialRepo.js';
import { BusquedaService }             from './application/BusquedaService.js';
import { AbrirFichaCommand }           from './application/commands/AbrirFichaCommand.js';
import { BuscarCommand }               from './application/commands/BuscarCommand.js';
import { CerrarFichaCommand }          from './application/commands/CerrarFichaCommand.js';
import { FichaView }                   from './presentation/FichaView.js';
import { ResultadosRenderer }          from './presentation/ResultadosRenderer.js';
import { AppController }               from './presentation/AppController.js';
import { resolverDom }                 from './presentation/dom.js';

function mostrarError(mensaje) {
  const contenedor = document.getElementById('results');
  if (contenedor) contenedor.innerHTML = `<div class="empty-state"><p>${mensaje}</p></div>`;
}

// Contrato con build_standalone.py: la versión de un solo archivo define
// window.__STANDALONE_DATA__ con el dataset ya incrustado; la PWA lo pide por red.
const fuenteIncrustada = window.__STANDALONE_DATA__
  ? async () => window.__STANDALONE_DATA__
  : undefined;

let dom, repository, medicamentos;
try {
  dom        = resolverDom();
  repository = new JsonMedicamentosRepository(fuenteIncrustada);
  medicamentos = await repository.load();
} catch (err) {
  console.error('[FichaRx] No se pudieron cargar los datos:', err);
  mostrarError('No se pudieron cargar los datos del manual. Revisa tu conexión y refresca la página.');
}

if (medicamentos) {
  try {
    const historialRepo     = new LocalStorageHistorialRepo();
    const busquedaService   = new BusquedaService();
    const fichaView         = new FichaView(dom);
    const resultadosRenderer = new ResultadosRenderer(dom.results);

    busquedaService.indexar(medicamentos);
    const { meta } = repository;
    if (meta) {
      dom.datasetVersion.textContent = `${meta.manual} v${meta.version} · datos del ${meta.generado}`;
    }

    const abrirCmd  = new AbrirFichaCommand({ repository, historialRepo, fichaView });
    const buscarCmd = new BuscarCommand({ busquedaService, repository, historialRepo, resultadosRenderer });
    const cerrarCmd = new CerrarFichaCommand({ fichaView });

    const controller = new AppController({ abrirCmd, buscarCmd, cerrarCmd, fichaView, repository, dom });
    controller.bindEvents();
    buscarCmd.execute('');
    controller.abrirDesdeHash();   // enlace directo: index.html#med-xxxxxxxxxx
  } catch (err) {
    console.error('[FichaRx] Error iniciando la interfaz:', err);
    mostrarError('Error iniciando la aplicación. Refresca la página; si persiste, avisa al equipo.');
  }

  if ('serviceWorker' in navigator) {
    // Sin recarga automática: una actualización se aplica en la siguiente visita
    try { await navigator.serviceWorker.register('sw.js'); }
    catch (err) { console.warn('[FichaRx] Service Worker no disponible:', err); }
  }
}
