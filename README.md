# FichaRx — Manual de Medicamentos FO-SF-20

Buscador offline de medicamentos para personal de salud. Reúne en una sola ficha
la información que el manual FO-SF-20 v8.1 reparte en 7 hojas de Excel:
estabilidad, diluciones, administración oral, multidosis y alto riesgo, entre otras.

> **Proyecto de investigación.** Es un prototipo para validar la experiencia de
> uso antes de invertir en un backend. No está destinado a uso clínico real ni a
> producción.

## Inicio rápido

### Opción A: un solo archivo

Descarga `prototipo_standalone.html` y ábrelo con doble clic en el navegador.
Incluye la app completa (HTML, CSS, JS, logo y datos), sin servidor ni internet.
Se quita el manifiesto y el Service Worker no puede registrarse desde `file://`, así que no se puede instalar como app.

### Opción B: PWA instalable

Solo necesitas Python 3 (o cualquier servidor de archivos estáticos) y un
navegador. No hay dependencias que instalar ni paso de compilación.

```bash
git clone https://github.com/Cescastro/FichaRx.git
cd FichaRx
python3 -m http.server 8080
```

Abre <http://localhost:8080> en Chrome o Edge. Para instalarla como app, usa la
opción "Instalar" de la barra de direcciones. Después de la primera carga
funciona sin conexión.

Para instalarla en un celular, la app debe estar publicada con HTTPS: los
navegadores solo habilitan el Service Worker en HTTPS o `localhost`. Los pasos
para Android y iPhone están en la pestaña **Acerca de**.

## Qué incluye

- **Búsqueda única** por nombre genérico, principio activo o nombre comercial.
  Ignora acentos y mayúsculas y acepta palabras incompletas.
- **Acceso rápido** por categoría: alto riesgo, oncológicos, fotosensibles y multidosis.
- **Ficha unificada** con presentaciones, diluciones, multidosis y horario de
  administración oral, en secciones colapsables.
- **Alerta de alto riesgo** destacada al inicio de la ficha.
- **Infusión en UCI/UCE**: preparaciones, flujo estándar y límites por medicamento.
- **Historial** de los últimos 5 medicamentos consultados, guardado en el navegador.
- **Uso sin conexión** como PWA instalable.

Atajos de teclado: `/` enfoca el buscador y `Esc` cierra la ficha.

### Búsquedas para probar

| Búsqueda | Qué muestra |
| --- | --- |
| `amiodarona` | Alto riesgo, 2 presentaciones y horario oral |
| `AMIODARÓNA` | Los mismos resultados, pese al acento y las mayúsculas |
| `morfina` | Alto riesgo, varias presentaciones y horario oral |
| `vancomicina` | Muchas presentaciones, de distintos laboratorios |
| `cefazolina` | Antibiótico con múltiples diluciones |
| `insulina` | Varios tipos de insulina, la mayoría de alto riesgo |

## Limitaciones conocidas

- **Algunos datos pueden estar en el medicamento equivocado.** El script une las
  hojas del Excel comparando el inicio del nombre, y a veces confunde un fármaco
  con una combinación que empieza igual. Por ejemplo, la ficha de
  levonorgestrel muestra el horario de levonorgestrel + etinilestradiol, y la
  alerta de alto riesgo de anfotericina B liposomal aparece en anfotericina B.
  Está corregido para UCI/UCE, pero no para horario oral, multidosis y alto riesgo.
- **El modo Paciente está oculto.** Aparece solo en fichas con textos para
  pacientes (campo `paciente`), y el dataset todavía no tiene ninguno.
- **Faltan datos de UCI/UCE**: el script no extrae los límites de volumen ni los
  bolos programados del Excel.
- **La búsqueda no corrige errores de escritura**: `amiodarnoa` no encuentra
  `amiodarona`.
- **Los códigos `rxcui` y `atc_code` están vacíos** en todos los registros.

## Visión

El proyecto tiene dos horizontes de impacto:

**1. Personal de salud en condiciones de acceso limitado**
El primer caso de uso es el que motivó el prototipo: profesionales clínicos que
trabajan con conectividad intermitente o nula — zonas rurales, emergencias,
entornos hospitalarios con infraestructura precaria. Para ellos, una app
offline-first con búsqueda rápida y ficha completa reemplaza tener que cargar
con el formulario impreso o depender de una intranet inestable.

**2. Cualquier persona que deba tomar un medicamento**
A largo plazo, la misma herramienta puede servir al público general: pacientes,
cuidadores y familiares que necesitan entender qué están tomando, en qué dosis
y con qué precauciones, en un lenguaje accesible. La información clínica
profesional y la orientada al paciente coexistirían en la misma ficha.

## Datos

`dataset_final.json` contiene 846 registros. Un mismo registro puede provenir de
varias hojas:

| Fuente | Registros |
| --- | ---: |
| Horario VO (administración oral) | 302 |
| Multidosis | 266 |
| Estabilidades generales | 234 |
| Oncológicos | 114 |
| UCI/UCE | 99 |
| Alto riesgo | 57 |
| Profilaxis quirúrgica | 14 |

### Actualizar los datos

El dataset se genera a partir del Excel que está en la raíz del repositorio. No
edites el JSON a mano: la siguiente ejecución del script sobrescribe los cambios.

```bash
python3 scripts/build_dataset.py --dry-run   # solo regenera el reporte de calidad
python3 scripts/build_dataset.py             # regenera los datos y el reporte
```

El script usa solo la biblioteca estándar de Python y escribe:

- `dataset_final.json`: los datos que carga la app.
- `dataset_report.txt`: reporte de calidad, con los campos que faltan en el manual.
- `prototipo_standalone.html`: la versión de un solo archivo, con los datos nuevos.

Si cambia el nombre del Excel o el orden de sus hojas, ajusta las rutas en el
script. Los `id` (`med-0001`…) siguen el orden alfabético, por lo que pueden
cambiar al agregar o quitar medicamentos.

## Arquitectura

Dos entregables que comparten datos y lógica de interfaz:

| Archivo | Rol |
| --- | --- |
| `index.html` | Entrada de la PWA. Carga `js/app.js` como módulo ES y `dataset_final.json` con `fetch` |
| `prototipo_standalone.html` | Un solo archivo generado desde `index.html`. No se edita a mano |
| `dataset_final.json` | 846 medicamentos consolidados desde el Excel (generado) |
| `sw.js` | Service Worker: cachea los assets para uso sin conexión |
| `manifest.webmanifest` | Nombre, íconos y colores de la app instalada |

El código JS sigue capas: `js/app.js` es la raíz de composición. Construye el
repositorio de datos (`JsonMedicamentosRepository`), el historial
(`LocalStorageHistorialRepo`), el `BusquedaService` y los comandos
(`BuscarCommand`, `AbrirFichaCommand`, `CerrarFichaCommand`), los conecta con
`AppController` y `FichaView`, y registra el Service Worker.

- **Carga de datos:** `JsonMedicamentosRepository.load()` usa
  `window.__STANDALONE_DATA__` si existe (versión standalone) y, si no, hace
  `fetch('dataset_final.json')`.
- **Búsqueda:** `BusquedaService` indexa en memoria los nombres normalizados
  (sin acentos ni mayúsculas) y puntúa cada medicamento por token: más puntos si
  el nombre empieza por el término o lo contiene al inicio de una palabra. Exige
  que todos los tokens coincidan y devuelve hasta 40 resultados.
- **Ficha:** `FichaBuilder` arma las secciones (`js/presentation/sections/`) a
  través de `SectionFactory`: alto riesgo, presentaciones, multidosis, horario
  VO, UCI/UCE, clínico, paciente y fuentes.
- **Offline:** `sw.js` precachea la lista `ASSETS`, que genera `build_sw.py`.
  Las navegaciones y los `.json` usan red primero (4 s de plazo; después usan la
  caché); CSS, JS e imágenes usan caché primero.
- **Versión de los datos:** `dataset_final.json` tiene la forma
  `{ meta, medicamentos }`. La pestaña "Acerca de" muestra manual, versión y
  fecha desde `meta`.
- **Enlaces directos:** `index.html#<id>` abre la ficha de ese medicamento (el id
  también queda en la URL al abrir una ficha desde la app).
- **Fuente de datos:** `app.js` inyecta al repositorio una función que devuelve
  el dataset. En el standalone, esa función lee `window.__STANDALONE_DATA__`
  (definido por `build_standalone.py`); en la PWA, el repositorio hace `fetch`.
- **DOM:** `js/presentation/dom.js` es el único lugar que conoce los IDs de
  `index.html`; si falta alguno, la app lo dice al arrancar.
- **Errores:** si fallan los datos o la interfaz, se muestra un mensaje distinto
  y el detalle queda en la consola.
- **Categorías:** las reglas de acceso rápido (alto riesgo, oncológicos…) viven
  en `js/domain/Categorias.js`.

## Flujo de datos

```text
FO-SF-20 ... V8 (1).xlsx
        │  scripts/build_dataset.py   (lee el .xlsx como zip/XML, solo biblioteca estándar)
        ▼
dataset_final.json  +  dataset_report.txt
        │  scripts/build_sw.py           (lista ASSETS y CACHE_NAME de sw.js)
        │  scripts/build_standalone.py
        ▼
sw.js  +  prototipo_standalone.html   (index.html + CSS + JS + logo + datos incrustados)
```

1. `build_dataset.py` lee 7 hojas del Excel, las fusiona por nombre normalizado
   (`merge_all`), ordena alfabéticamente, asigna `id` y escribe
   `dataset_final.json` y `dataset_report.txt`. Con `--dry-run` solo escribe el
   reporte.
2. `build_sw.py` reescribe el bloque `ASSETS`/`CACHE_NAME` de `sw.js`. El nombre
   de la caché lleva un hash del contenido de los assets, así que cambia solo
   cuando cambia algún archivo.
3. `build_standalone.py` parte de `index.html`,
   incrusta el CSS, el logo en base64 y el dataset (`window.__STANDALONE_DATA__`),
   y concatena los módulos JS en orden de dependencias, sin `import`/`export`.
   Falla si dos módulos declaran el mismo nombre de nivel superior.
4. La app lee los datos: la PWA desde el JSON; el standalone desde los datos
   incrustados.

## Desarrollo

HTML, CSS y JavaScript sin framework, con módulos ES nativos.

```text
index.html                 Entrada de la PWA
dataset_final.json         Datos que carga la app (generado)
dataset_report.txt         Reporte de calidad del dataset (generado)
FO-SF-20 GUIA ... V8.xlsx  Fuente de los datos
img/RxLogo.png             Logo e ícono de instalación
CLAUDE.md, AGENTS.md       Guías para agentes de IA
sw.js                      Service Worker (caché offline)
manifest.webmanifest       Nombre, íconos y colores de la app instalada
css/styles.css             Estilos
prototipo_standalone.html  Versión de un solo archivo (generada)
scripts/
├── build_dataset.py       Excel → JSON y reporte
├── build_sw.py            Lista de assets y versión de caché de sw.js
└── build_standalone.py    PWA → standalone
tests/                     Pruebas con node:test, sin dependencias
js/
├── app.js                 Arranque: crea y conecta los componentes
├── domain/                Medicamento y sus reglas
├── application/           Búsqueda y comandos (buscar, abrir y cerrar ficha)
├── infrastructure/        Carga del JSON e historial en localStorage
├── presentation/          Eventos, resultados y ficha
│   └── sections/          Una clase por sección de la ficha
└── utils/                 Normalización de texto y escape de HTML
```

**Para agregar una sección a la ficha:** crea la clase en
`js/presentation/sections/`, regístrala en `SectionFactory.js`, inclúyela en
`FichaBuilder.js` y ejecuta `python3 scripts/build_sw.py` para que entre en `ASSETS`.

**Pruebas:** `node --test tests/*.test.mjs` (requiere Node; no es parte de la app).
`build_dataset.py` además valida el dataset (ids únicos, nombre, tipos) antes de
escribirlo.

**Al cambiar CSS, JS, imágenes o datos:** ejecuta `python3 scripts/build_sw.py`.
Esos archivos se sirven primero desde la caché y, sin regenerar `CACHE_NAME`, los
usuarios seguirían viendo la versión anterior.

**Al cambiar cualquier parte de la app:** regenera también la versión de un solo
archivo con `python3 scripts/build_standalone.py`. No la edites a mano. Ambos
scripts aceptan `--check` para comprobar que los generados están al día.

## Fuera de alcance

El prototipo no incluye backend, autenticación, ETL en servidor ni base de datos.
Quedan para la fase de MVP. Tampoco hay sistema de build, gestor de paquetes,
framework ni bundler: no se agregan a menos que se pida expresamente.
