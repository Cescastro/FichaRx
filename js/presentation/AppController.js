// Controller (GRASP): punto de entrada único para eventos del sistema
// Facade (GoF): oculta la complejidad del wiring de comandos al resto de la app
// Compose Method: bindEvents() es una secuencia de intenciones al mismo nivel
export class AppController {
  _currentTab = 'inicio';
  _currentFichaId = null;

  constructor({ abrirCmd, buscarCmd, cerrarCmd, fichaView, repository, dom }) {
    this._dom        = dom;
    this._abrir      = abrirCmd;
    this._buscar     = buscarCmd;
    this._cerrar     = cerrarCmd;
    this._fichaView  = fichaView;
    this._repository = repository;
  }

  bindEvents() {
    this._bindTabNavigation();
    this._bindBusqueda();
    this._bindResultados();
    this._bindFicha();
    this._bindNavegacion();
    this._bindTeclado();
    this._bindConectividad();
  }

  // Deep link: si la URL trae #<id> de un medicamento existente, abre su ficha
  abrirDesdeHash() {
    const id = location.hash.slice(1);
    if (!id || !this._repository.getById(id)) return;
    this._currentFichaId = id;
    this._abrir.execute(id);
  }

  showTab(name) {
    this._currentTab = name;
    this._dom.tabBotones().forEach(b => {
      b.classList.toggle('active', b.dataset.tab === name);
    });
    this._dom.tabPaneles().forEach(p => {
      p.classList.toggle('hidden', p.id !== 'tab-' + name);
    });
    window.scrollTo(0, 0);
    if (name === 'inicio') {
      setTimeout(() => this._dom.search.focus(), 50);
    } else {
      this._dom.headerSearchWrap.classList.remove('visible');
    }
  }

  _bindTabNavigation() {
    this._dom.tabNav.addEventListener('click', e => {
      const btn = e.target.closest('.tab-btn');
      if (btn) this.showTab(btn.dataset.tab);
    });
  }

  _bindBusqueda() {
    const mainSearch   = this._dom.search;
    const headerSearch = this._dom.headerSearch;
    const headerWrap   = this._dom.headerSearchWrap;

    mainSearch.addEventListener('input', e => {
      headerSearch.value = e.target.value;
      this._buscar.execute(e.target.value);
    });

    headerSearch.addEventListener('input', e => {
      mainSearch.value = e.target.value;
      this._buscar.execute(e.target.value);
    });

    new IntersectionObserver(([entry]) => {
      if (this._currentTab === 'inicio') {
        headerWrap.classList.toggle('visible', !entry.isIntersecting);
      }
    }, { threshold: 0 }).observe(mainSearch);
  }

  _bindResultados() {
    const container = this._dom.results;
    container.addEventListener('click',   e => this._handleResultadosClick(e));
    container.addEventListener('keydown', e => this._handleResultadosKeydown(e));
  }

  _handleResultadosClick(e) {
    if (e.target.closest('[data-action="clear-historial"]')) {
      this._buscar.limpiarHistorial();
      return;
    }
    if (e.target.closest('[data-action="clear-categoria"]')) {
      this._buscar.execute('');
      return;
    }
    const chip = e.target.closest('[data-categoria]');
    if (chip) {
      this._buscar.executeCategoria(chip.dataset.categoria);
      return;
    }
    const item = e.target.closest('[data-id]');
    if (item) {
      this._currentFichaId = item.dataset.id;
      this._abrir.execute(this._currentFichaId);
    }
  }

  _handleResultadosKeydown(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const item = e.target.closest('[data-id]');
    if (!item) return;
    e.preventDefault();
    this._currentFichaId = item.dataset.id;
    this._abrir.execute(this._currentFichaId);
  }

  _bindFicha() {
    this._dom.backBtn.addEventListener('click', () => this._cerrar.execute());
    const fichaContent = this._dom.fichaContent;
    fichaContent.addEventListener('click', e => this._handleFichaClick(e));
  }

  _handleFichaClick(e) {
    const sectionHead = e.target.closest('[data-toggle="section"]');
    if (sectionHead) {
      sectionHead.closest('.section').classList.toggle('collapsed');
      return;
    }
    const presHead = e.target.closest('[data-toggle="pres"]');
    if (presHead) {
      presHead.closest('.presentacion-card').classList.toggle('collapsed');
      return;
    }
    const btn = e.target.closest('.mode-btn');
    if (!btn) return;

    const modo = btn.dataset.modo;
    this._fichaView.setModo(modo);
    if (this._currentFichaId === null) return;
    if (!this._repository) return;
    const record = this._repository.getById(this._currentFichaId);
    if (record) {
      this._fichaView.renderContent(record);
    }
  }

  _bindNavegacion() {
    window.addEventListener('popstate', e => {
      if (e.state?.view === 'ficha' && e.state.id) {
        // Adelante/atrás hacia una ficha: se reabre sin registrar otra entrada de historial
        const m = this._repository.getById(e.state.id);
        if (m) {
          this._currentFichaId = e.state.id;
          this._fichaView.renderHeader(m);
          this._fichaView.renderContent(m);
          this._fichaView.open();
        }
      } else {
        this._fichaView.close();
      }
    });
  }

  _bindTeclado() {
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && this._fichaView.isOpen()) {
        this._cerrar.execute();
      }
      if (e.key === '/' && !e.target.matches('input')) {
        e.preventDefault();
        this._dom.search.focus();
      }
    });
  }

  _bindConectividad() {
    const badge = this._dom.offlineBadge;
    const update = () => {
      badge.classList.toggle('off', !navigator.onLine);
      badge.title = navigator.onLine ? 'Disponible offline' : 'Sin conexión · funcionando';
    };
    window.addEventListener('online',  update);
    window.addEventListener('offline', update);
    update();
  }
}
