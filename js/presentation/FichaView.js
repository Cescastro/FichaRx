import { FichaBuilder } from './FichaBuilder.js';

// Pure Fabrication (GRASP): abstrae el DOM de la ficha; los Commands no tocan el DOM directamente
export class FichaView {
  constructor() {
    this._overlay    = document.getElementById('ficha');
    this._container  = document.getElementById('ficha-content');
    this._titleEl    = document.getElementById('ficha-title');
    this._subtitleEl = document.getElementById('ficha-subtitle');
    this._riesgoBar  = document.getElementById('riesgo-strip');
    this._modo      = 'clinico';
  }

  renderHeader(medicamento) {
    this._titleEl.textContent    = medicamento.nombre;
    this._subtitleEl.textContent = medicamento.subtitulo;
    this._riesgoBar.style.display = medicamento.esAltoRiesgo ? 'flex' : 'none';
  }

  renderModoToggle() {
    return `<div class="ficha-mode-toggle">
      <button class="mode-btn${this._modo === 'clinico' ? ' active' : ''}" data-modo="clinico">Clínico</button>
      <button class="mode-btn${this._modo === 'paciente' ? ' active' : ''}" data-modo="paciente">Paciente</button>
    </div>`;
  }

  renderContent(medicamento) {
    // Sin textos para pacientes no hay nada que alternar: se muestra solo la ficha clínica
    const conPaciente = medicamento.tieneInfoPaciente;
    const modo = conPaciente ? this._modo : 'clinico';
    this._container.innerHTML = (conPaciente ? this.renderModoToggle() : '')
      + new FichaBuilder(medicamento, modo).build();
  }

  setModo(modo) {
    if (modo !== 'clinico' && modo !== 'paciente') return;
    this._modo = modo;
  }

  getModo() {
    return this._modo;
  }

  open() {
    this._overlay.classList.add('open');
    this._overlay.scrollTop = 0;
  }

  close() {
    this._overlay.classList.remove('open');
  }

  isOpen() {
    return this._overlay.classList.contains('open');
  }

  navigateTo(idx) {
    history.pushState({ view: 'ficha', idx }, '', '#med-' + idx);
  }
}
