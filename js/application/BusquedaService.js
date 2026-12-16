import { normalizar } from '../utils/normalizer.js';

// Pure Fabrication (GRASP): servicio sin contraparte en el dominio real
export class BusquedaService {
  constructor() {
    this._indice = [];
  }

  indexar(medicamentos) {
    this._indice = medicamentos.map(m => ({
      id: m.id,
      haystack: normalizar(m.getTodosLosNombres().join(' ')),
    }));
  }

  // Devuelve { items, total }: items está limitado a `limite`; total es el número real de coincidencias
  buscar(query, limite = 40) {
    const q = normalizar(query);
    if (!q) return { items: [], total: 0 };
    const tokens = q.split(/\s+/).filter(Boolean);
    const resultados = [];
    for (const entry of this._indice) {
      const score = this._puntuar(entry.haystack, q, tokens);
      if (score > 0) resultados.push({ id: entry.id, score });
    }
    resultados.sort((a, b) => b.score - a.score);
    return { items: resultados.slice(0, limite), total: resultados.length };
  }

  // Compose Method: un paso del algoritmo de puntuación por token
  _puntuar(haystack, q, tokens) {
    let score = 0;
    let matchTokens = 0;
    for (const t of tokens) {
      if (!haystack.includes(t)) continue;
      matchTokens++;
      if (haystack.startsWith(t))        score += 100;
      else if (haystack.includes(' ' + t)) score += 50;
      else                                score += 10;
    }
    if (matchTokens < tokens.length) return 0;
    if (haystack === q)              score += 1000;
    if (haystack.startsWith(q))      score += 200;
    return score;
  }
}
