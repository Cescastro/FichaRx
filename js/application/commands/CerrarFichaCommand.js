// Command (GoF): encapsula la acción "cerrar la ficha"
export class CerrarFichaCommand {
  constructor({ fichaView }) {
    this._fichaView = fichaView;
  }

  execute() {
    this._fichaView.close();
    if (history.state?.directo) {
      // Entrada creada por un enlace directo: volver atrás saldría de la app
      history.replaceState(null, '', location.pathname + location.search);
    } else if (location.hash.startsWith('#med-')) {
      history.back();
    }
  }
}
