# AGENTS.md — FichaRx / Manual de Medicamentos FO-SF-20

> Guía para agentes de IA (Copilot, Cursor, Claude, etc.). Ver [CLAUDE.md](CLAUDE.md) para instrucciones específicas de Claude Code.

## Contexto del proyecto

Prototipo UX para **FO-SF-20 v8.1** — guía clínica de referencia de medicamentos. Objetivo: validar la experiencia de búsqueda + ficha unificada antes de construir un backend. **Sin sistema de build, sin npm, sin framework — todo vanilla HTML/CSS/ES Modules.**

## Cómo ejecutar

```bash
# PWA (recomendado — habilita instalación + offline)
python -m http.server 8080
# abrir http://localhost:8080 en Chrome/Edge

# Standalone (sin servidor)
# abrir prototipo_standalone.html directamente en el navegador
```

No hay `npm install`, `build`, ni paso de compilación.

## Arquitectura

Ver [CLAUDE.md § Architecture](CLAUDE.md) para la tabla de archivos clave.

### Módulos JS (todos `type="module"`)

```
js/app.js             ← arranque: crea y conecta las dependencias
js/domain/            ← Medicamento: reglas y campos derivados
js/application/       ← BusquedaService y comandos (buscar, abrir, cerrar ficha)
js/infrastructure/    ← carga del JSON e historial en localStorage
js/presentation/      ← AppController (eventos), FichaView, FichaBuilder, resultados
  └─ sections/        ← una clase por sección de la ficha
js/utils/             ← html.js (escapeHtml), normalizer.js (normalizar)
```

Para agregar una sección: clase en `sections/` → registro en `SectionFactory.js` → paso en `FichaBuilder.js` → `python3 scripts/build_sw.py` (genera `ASSETS`).

### CSS

`css/styles.css` usa CSS custom properties para el sistema de diseño (paleta teal/coral/purple/amber). No uses valores de color hardcodeados — referencia las variables existentes.

## Reglas críticas para agentes

### 1. No editar archivos generados
`dataset_final.json`, `dataset_report.txt` y `prototipo_standalone.html` se generan con scripts:
- Cambios en los datos o en el ETL: `python3 scripts/build_dataset.py` (regenera JSON y reporte), luego `build_sw.py` y `build_standalone.py`.
- Cambios en HTML, CSS, JS o logo: `python3 scripts/build_sw.py` y `python3 scripts/build_standalone.py`.
- Pruebas: `node --test tests/*.test.mjs`.
- `--check` en ambos scripts verifica que `sw.js` y el standalone están al día.

El ETL une hojas por prefijo del nombre y puede asignar datos al medicamento equivocado. Al tocar `merge_all`, compara el JSON antes y después.

### 2. Service Worker — bump de versión
`ASSETS` y `CACHE_NAME` de `sw.js` los genera `python3 scripts/build_sw.py` (el nombre lleva un hash del contenido). No los edites a mano. Si no se regenera tras un cambio, los usuarios verán la versión anterior indefinidamente.

### 3. Clave de localStorage (nombre legacy)
El historial guarda ids estables de medicamento (no posiciones) en la clave `fichaRx_historial_v2`; la clave anterior `medicheck_historial` se elimina al arrancar. Los ids salen de un hash de la clave del medicamento en `build_dataset.py`: no los regeneres con otro esquema sin migrar el historial.

### 4. Schema del dataset — campos opcionales
No todos los medicamentos tienen todos los campos. Los garantizados son `id`, `nombre_generico`, `nombre_base`, `principio_activo`, `clave` y `fuentes`. Los demás son opcionales:
- `presentaciones[]` — solo si hay datos de estabilidad/administración
- `vida_multidosis[]` — solo si hay datos de multidosis
- `horario_vo` — solo si hay datos de administración oral
- `alto_riesgo` (objeto, no booleano) — solo en 57 medicamentos; contiene `pauta_vigilancia`
- `uci_uce[]` — preparaciones y límites de infusión
- `clinico` — derivado de `horario_vo` y `alto_riesgo`
- `paciente` — aún sin datos; el selector Clínico/Paciente aparece solo si existe
- `fuentes[]` — array con las hojas Excel que aportaron datos

Siempre usar optional chaining (`?.`) al leer campos de presentaciones o subcampos.

### 5. Fuera de alcance (no agregar)
Backend, autenticación, base de datos, bundlers, frameworks JS, dependencias npm. Ver [README.md](README.md) para la lista completa de lo diferido al MVP.

## Convenciones de código

- Nombres de funciones y variables en **camelCase español** (ej. `buscar`, `renderResultados`, `abrirFicha`)
- Sin comentarios que expliquen *qué* hace el código — solo el *por qué* cuando no sea obvio
- Sin `console.log` de depuración en commits
- `escapeHtml` de `js/utils/html.js` es obligatorio al insertar cualquier dato del dataset en el DOM

## Tests manuales sugeridos

Buscar estos medicamentos para verificar casos representativos:
`amiodarona` (alto riesgo), `vancomicina`, `morfina`, `acetaminofen`, `cefazolina`, `insulina`, `norepinefrina` (UCI/UCE, 8 preparaciones)
