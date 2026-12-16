import { SectionRenderer } from './SectionRenderer.js';
import { escapeHtml } from '../../utils/html.js';

const PUMP_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`;

// Strategy (GoF): preparaciones y límites de infusión usados en UCI/UCE
export class UciUceSection extends SectionRenderer {
  get iconClass() { return 'icon-coral'; }
  get iconSvg()   { return PUMP_SVG; }
  get title()     { return 'Infusión en UCI/UCE'; }
  hasData(data)   { return data?.length > 0; }

  _renderBody(entradas) {
    return this._agrupar(entradas).map(g => this._renderGrupo(g)).join('');
  }

  // El manual repite nombre y comentarios en cada preparación: se muestran una sola vez
  _agrupar(entradas) {
    const grupos = new Map();
    for (const e of entradas) {
      const nombre = e.nombre_full || e.nombre;
      const clave  = JSON.stringify([nombre, e.grupo, e.comentarios]);
      if (!grupos.has(clave)) {
        grupos.set(clave, { nombre, grupo: e.grupo, comentarios: e.comentarios, preparaciones: [] });
      }
      grupos.get(clave).preparaciones.push(e);
    }
    return [...grupos.values()];
  }

  _renderGrupo({ nombre, grupo, comentarios, preparaciones }) {
    return `<div class="presentacion-card">
      <div class="pres-head">
        <span class="pres-name">${escapeHtml(nombre)}</span>
        ${grupo ? `<span class="pres-lab">${escapeHtml(grupo)}</span>` : ''}
      </div>
      ${comentarios ? `<div class="prose">${escapeHtml(comentarios)}</div>` : ''}
      <div class="uci-table-wrap" tabindex="0" role="region" aria-label="Preparaciones y límites de ${escapeHtml(nombre)}">
        <table class="uci-table">
          <thead><tr>
            <th scope="col">Soluto</th>
            <th scope="col">Volumen total</th>
            <th scope="col">Límite suave inferior</th>
            <th scope="col">Flujo estándar</th>
            <th scope="col">Límite duro superior</th>
          </tr></thead>
          <tbody>${preparaciones.map(p => this._renderFila(p)).join('')}</tbody>
        </table>
      </div>
    </div>`;
  }

  _renderFila({ soluto, volumen_total, limites = {} }) {
    return `<tr>${[soluto, volumen_total, limites.suave_inferior, limites.flujo_estandar, limites.duro_superior]
      .map(v => `<td>${escapeHtml(v || '—')}</td>`).join('')}</tr>`;
  }
}
