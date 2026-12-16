import { Medicamento } from '../domain/Medicamento.js';

// DIP (SOLID): los Commands dependen de este contrato, no de fetch/localStorage directamente
export class JsonMedicamentosRepository {
  constructor() {
    this._data = [];
    this._porId = new Map();
    this.meta = null;
  }

  async load() {
    const payload = window.__STANDALONE_DATA__
      || await fetch('dataset_final.json').then(r => r.json());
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
