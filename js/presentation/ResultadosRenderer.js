import { escapeHtml } from '../utils/html.js';
import { normalizar }  from '../utils/normalizer.js';

const CHIPS = [
  { key: 'alto_riesgo',   label: 'Alto riesgo',   cls: 'riesgo',
    icon: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>' },
  { key: 'oncologico',    label: 'Oncológicos',   cls: 'onco',
    icon: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>' },
  { key: 'fotosensible',  label: 'Fotosensibles', cls: 'foto',
    icon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' },
  { key: 'multidosis',    label: 'Multidosis',    cls: 'multi',
    icon: '<rect x="3" y="8" width="18" height="10" rx="2"/><path d="M7 8V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/>' },
];

// Pure Fabrication (GRASP): genera HTML de resultados sin lógica de negocio
// La lógica de tags y nombres vive en Medicamento (Information Expert)
export class ResultadosRenderer {
  constructor(container) {
    this._container = container;
  }

  renderVacio(totalMeds, counts) {
    this._container.innerHTML = `
      ${this._renderChips(counts)}
      <div class="empty-state">
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/>
          <path d="m8.5 8.5 7 7"/>
        </svg>
        <p style="font-size: 15px; margin-bottom: 6px;">Busca por nombre genérico o comercial</p>
        <p style="font-size: 13px;">${totalMeds} medicamentos disponibles · 100% offline</p>
      </div>`;
  }

  renderHistorial(medicamentosConId, counts) {
    let html = `
      ${this._renderChips(counts)}
      <div class="stats">
        <span style="display:flex;align-items:center;gap:6px;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
          </svg>
          Consultados recientemente
        </span>
        <button data-action="clear-historial"
                style="font-size:12px;color:var(--text-muted);text-decoration:underline;cursor:pointer;">
          Borrar
        </button>
      </div>`;
    const iconoReloj = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
           style="color:var(--gray-400);flex-shrink:0;">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </svg>`;
    for (const { medicamento, id } of medicamentosConId) {
      html += this._itemRow(medicamento, id, escapeHtml(medicamento.nombre), iconoReloj);
    }
    this._container.innerHTML = html;
  }

  renderCategoria(medicamentosConId, label) {
    const { length } = medicamentosConId;
    let html = `
      <div class="stats">
        <span class="cat-active-label">
          <button class="cat-back-btn" data-action="clear-categoria" aria-label="Volver">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
          </button>
          ${escapeHtml(label)} · ${length}
        </span>
        <span>Toca para ver la ficha</span>
      </div>`;
    for (const { medicamento, id } of medicamentosConId) {
      html += this._itemRow(medicamento, id, escapeHtml(medicamento.nombre));
    }
    this._container.innerHTML = html;
  }

  renderSinResultados(query) {
    this._container.innerHTML = `
      <div class="empty-state">
        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"/><line x1="8" y1="12" x2="16" y2="12"/>
        </svg>
        <p style="font-size: 15px;">No encontramos "${escapeHtml(query)}"</p>
        <p style="font-size: 13px; margin-top: 4px;">Intenta con el nombre genérico o revisa la ortografía.</p>
      </div>`;
  }

  renderResultados(resultadosConMed, query, total = resultadosConMed.length) {
    const { length } = resultadosConMed;
    const conteo = total > length
      ? `Mostrando ${length} de ${total} resultados · escribe más para acotar`
      : `${length} resultado${length !== 1 ? 's' : ''}`;
    let html = `<div class="stats">
      <span>${conteo}</span>
      <span>Toca para ver la ficha</span>
    </div>`;
    for (const { medicamento, id } of resultadosConMed) {
      html += this._itemRow(medicamento, id, this._resaltar(medicamento.nombre, query));
    }
    this._container.innerHTML = html;
  }

  _renderChips(counts) {
    if (!counts) return '';
    return `
      <div class="cat-chips">
        <div class="cat-chips-label">Acceso rápido</div>
        <div class="cat-chips-row">
          ${CHIPS.map(c => `
            <button class="cat-chip cat-chip-${c.cls}" data-categoria="${c.key}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${c.icon}</svg>
              ${c.label}
              <span class="cat-chip-count">${counts[c.key] ?? 0}</span>
            </button>`).join('')}
        </div>
      </div>`;
  }

  _itemRow(medicamento, id, nombreHtml, leadingIcon = '') {
    const comerciales = medicamento.getNombresComerciales();
    return `
      <div class="result-item${medicamento.esAltoRiesgo ? ' is-riesgo' : ''}"
           data-id="${escapeHtml(id)}" tabindex="0">
        ${leadingIcon}
        <div style="flex:1; min-width: 0;">
          <div class="result-name">
            ${nombreHtml}${this._renderTags(medicamento)}
          </div>
          ${comerciales.length ? `<div class="result-meta">${escapeHtml(comerciales.join(' · '))}</div>` : ''}
          ${medicamento.raw.grupo_farmacologico
            ? `<span class="result-group">${escapeHtml(medicamento.raw.grupo_farmacologico)}</span>`
            : ''}
        </div>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
             style="color: var(--gray-400); flex-shrink: 0;">
          <path d="m9 18 6-6-6-6"/>
        </svg>
      </div>`;
  }

  _renderTags(medicamento) {
    return medicamento.getTags()
      .map(t => `<span class="tag-${t.type}">${t.label}</span>`)
      .join('');
  }

  _resaltar(texto, query) {
    if (!query) return escapeHtml(texto);
    const qn  = normalizar(query);
    const tn  = normalizar(texto);
    const idx = tn.indexOf(qn);
    if (idx < 0) return escapeHtml(texto);
    return escapeHtml(texto.slice(0, idx))
      + '<em>' + escapeHtml(texto.slice(idx, idx + qn.length)) + '</em>'
      + escapeHtml(texto.slice(idx + qn.length));
  }
}
