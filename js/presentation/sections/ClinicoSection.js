import { SectionRenderer } from './SectionRenderer.js';
import { escapeHtml } from '../../utils/html.js';

// Strategy (GoF): sección que muestra los datos clínicos del medicamento
export class ClinicoSection extends SectionRenderer {
  get iconClass() { return 'icon-purple'; }
  get iconSvg() {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a9 9 0 0 1 9 9v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-6a9 9 0 0 1 9-9z"/><path d="M9 12h6M12 9v6"/></svg>`;
  }
  get title() { return 'Información clínica'; }

  hasData(data) {
    if (!data) return false;
    return Object.values(data).some(v => {
      if (typeof v === 'string') return Boolean(v.trim());
      if (typeof v === 'object' && v) return Object.values(v).some(x => typeof x === 'string' ? Boolean(x.trim()) : Boolean(x));
      return Boolean(v);
    });
  }

  _renderBody(clinico) {
    const lines = [];
    if (clinico.horario_vo) {
      const horario = clinico.horario_vo.horario || ''; 
      const tomarCon = clinico.horario_vo.tomar_con || '';
      lines.push(`<div class="subsection"><div class="subsection-title">Horario oral</div><dl class="kv">
        ${horario ? `<dt>Horario</dt><dd>${escapeHtml(horario)}</dd>` : ''}
        ${tomarCon ? `<dt>Tomar con</dt><dd>${escapeHtml(tomarCon)}</dd>` : ''}
      </dl></div>`);
    }
    if (clinico.pauta_vigilancia) {
      lines.push(`<div class="subsection"><div class="subsection-title">Pauta de vigilancia</div><div class="prose">${escapeHtml(clinico.pauta_vigilancia)}</div></div>`);
    }
    if (clinico.indicaciones) {
      lines.push(`<div class="subsection"><div class="subsection-title">Indicaciones</div><div class="prose">${escapeHtml(clinico.indicaciones)}</div></div>`);
    }
    if (clinico.contraindicaciones) {
      lines.push(`<div class="subsection"><div class="subsection-title">Contraindicaciones</div><div class="prose">${escapeHtml(clinico.contraindicaciones)}</div></div>`);
    }
    return lines.join('');
  }
}
