// Guarda los ids estables de los medicamentos consultados (no posiciones del array).
// Clave nueva: la anterior almacenaba índices numéricos que dejan de ser válidos si cambia el dataset.
const KEY = 'fichaRx_historial_v2';
const KEY_LEGACY = 'medicheck_historial';

export class LocalStorageHistorialRepo {
  constructor() {
    try { localStorage.removeItem(KEY_LEGACY); } catch { /* sin acceso a storage */ }
  }

  get() {
    try {
      const h = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(h) ? h.filter(id => typeof id === 'string') : [];
    } catch { return []; }
  }

  guardar(id) {
    const h = this.get().filter(i => i !== id);
    h.unshift(id);
    try { localStorage.setItem(KEY, JSON.stringify(h.slice(0, 5))); } catch { /* cuota o modo privado */ }
  }

  limpiar() {
    try { localStorage.removeItem(KEY); } catch { /* sin acceso a storage */ }
  }
}
