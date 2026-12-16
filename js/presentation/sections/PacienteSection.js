import { SectionRenderer } from './SectionRenderer.js';
import { escapeHtml } from '../../utils/html.js';

// Strategy (GoF): sección que muestra la versión paciente del medicamento
export class PacienteSection extends SectionRenderer {
  get iconClass() { return 'icon-teal'; }
  get iconSvg() {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4z"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>`;
  }
  get title() { return 'Información para pacientes'; }

  hasData(data) {
    if (!data) return false;
    return Object.values(data).some(v => typeof v === 'string' ? Boolean(v.trim()) : Boolean(v));
  }

  _renderBody(paciente) {
    return [`para_que_sirve`, `como_tomar`, `precauciones`]
      .map(key => {
        const value = paciente[key];
        if (!value) return '';
        const titles = {
          para_que_sirve: '¿Para qué sirve?',
          como_tomar: '¿Cómo tomarlo?',
          precauciones: 'Precauciones',
        };
        return `<div class="subsection"><div class="subsection-title">${titles[key]}</div><div class="prose">${escapeHtml(value)}</div></div>`;
      })
      .join('');
  }
}
