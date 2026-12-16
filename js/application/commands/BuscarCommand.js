// Command (GoF): encapsula la acción "buscar y mostrar resultados"
// Compose Method + SLAP: execute() delega a pasos nombrados al mismo nivel
const CATEGORIAS = {
  alto_riesgo:   { label: 'Alto riesgo',   test: m => m.esAltoRiesgo },
  oncologico:    { label: 'Oncológicos',   test: m => m.esOncologico },
  fotosensible:  { label: 'Fotosensibles', test: m => m.esFotosensible },
  multidosis:    { label: 'Multidosis',    test: m => m.esMultidosis },
};

export class BuscarCommand {
  _categoriaCounts = null;

  constructor({ busquedaService, repository, historialRepo, resultadosRenderer }) {
    this._busquedaService   = busquedaService;
    this._repository        = repository;
    this._historialRepo     = historialRepo;
    this._resultadosRenderer = resultadosRenderer;
  }

  execute(query) {
    if (!query) {
      this._renderSinQuery();
    } else {
      this._renderConQuery(query);
    }
  }

  executeCategoria(categoria) {
    const cat = CATEGORIAS[categoria];
    if (!cat) return;
    const conMedicamento = this._repository.getAll()
      .map((medicamento, idx) => ({ medicamento, idx }))
      .filter(({ medicamento }) => cat.test(medicamento));
    this._resultadosRenderer.renderCategoria(conMedicamento, cat.label);
  }

  limpiarHistorial() {
    this._historialRepo.limpiar();
    this.execute('');
  }

  _renderSinQuery() {
    const historial = this._historialRepo.get();
    const conMedicamento = this._hidratarHistorial(historial);
    const counts = this._contarCategorias();
    if (!conMedicamento.length) {
      this._resultadosRenderer.renderVacio(this._repository.getAll().length, counts);
    } else {
      this._resultadosRenderer.renderHistorial(conMedicamento, counts);
    }
  }

  _contarCategorias() {
    if (this._categoriaCounts) return this._categoriaCounts;
    const meds = this._repository.getAll();
    this._categoriaCounts = Object.fromEntries(
      Object.entries(CATEGORIAS).map(([key, { test }]) => [key, meds.filter(test).length])
    );
    return this._categoriaCounts;
  }

  _renderConQuery(query) {
    const resultados = this._busquedaService.buscar(query);
    if (!resultados.length) {
      this._resultadosRenderer.renderSinResultados(query);
      return;
    }
    const conMedicamento = resultados.map(r => ({
      idx: r.idx,
      medicamento: this._repository.getByIndex(r.idx),
    }));
    this._resultadosRenderer.renderResultados(conMedicamento, query);
  }

  _hidratarHistorial(historial) {
    return historial
      .map(idx => ({ idx, medicamento: this._repository.getByIndex(idx) }))
      .filter(({ medicamento }) => Boolean(medicamento));
  }
}
