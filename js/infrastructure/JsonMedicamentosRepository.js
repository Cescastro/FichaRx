import { Medicamento } from '../domain/Medicamento.js';

// DIP (SOLID): los Commands dependen de este contrato, no de fetch/localStorage directamente
export class JsonMedicamentosRepository {
  // fuente: función async que devuelve el dataset ({ meta, medicamentos } o una lista).
  // La app la inyecta desde app.js; por defecto lee dataset_final.json.
  constructor(fuente = () => fetch('dataset_final.json').then(r => {
    if (!r.ok) throw new Error(`dataset_final.json respondió ${r.status}`);
    return r.json();
  })) {
    this._fuente = fuente;
    this._data = [];
    this._porId = new Map();
    this.meta = null;
  }

  async load() {
    const payload = await this._fuente();
    // Formato actual: { meta, medicamentos }. Se acepta también una lista simple.
    this.meta  = Array.isArray(payload) ? null : (payload.meta ?? null);
    const raw  = Array.isArray(payload) ? payload : payload.medicamentos;
    this._data = raw.map(m => new Medicamento(m));
    this._porId = new Map(this._data.map(m => [m.id, m]));
    return this._data;
  }

  getById(id) {
    return this._porId.get(id) ?? null;
  }

  getAll() {
    return this._data;
  }
}
