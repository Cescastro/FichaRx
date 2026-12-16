# FichaRx — Manual de Medicamentos FO-SF-20

Buscador offline de medicamentos para personal de salud. Reúne en una sola ficha
la información que el manual FO-SF-20 v8.1 reparte en 7 hojas de Excel:
estabilidad, diluciones, administración oral, multidosis y alto riesgo, entre otras.

> **Proyecto de investigación.** Es un prototipo para validar la experiencia de
> uso antes de invertir en un backend. No está destinado a uso clínico real ni a
> producción.

## Inicio rápido

### Opción A: un solo archivo

Descarga `prototipo_standalone.html` y ábrelo con doble clic en Chrome. Incluye
la app completa y los datos, sin servidor ni internet. No se puede instalar como app.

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

## Desarrollo

HTML, CSS y JavaScript sin framework, con módulos ES nativos.

```text
index.html                 Entrada de la PWA
sw.js                      Service Worker (caché offline)
manifest.webmanifest       Nombre, íconos y colores de la app instalada
css/styles.css             Estilos
prototipo_standalone.html  Versión de un solo archivo (generada)
scripts/
├── build_dataset.py       Excel → JSON y standalone
└── build_standalone.py    PWA → standalone
js/
├── app.js                 Arranque: crea y conecta los componentes
├── domain/                Medicamento y sus reglas
├── application/           Búsqueda y comandos (buscar, abrir y cerrar ficha)
├── infrastructure/        Carga del JSON e historial en localStorage
├── presentation/          Eventos, resultados y ficha
│   └── sections/          Una clase por sección de la ficha
└── utils/                 Normalización de texto y escape de HTML
```

Los archivos `js/ficha.js`, `js/history.js`, `js/render.js`, `js/search.js` y
`js/utils.js` son de una versión anterior y la app ya no los carga.

**Para agregar una sección a la ficha:** crea la clase en
`js/presentation/sections/`, regístrala en `SectionFactory.js`, inclúyela en
`FichaBuilder.js` y agrega el archivo a `ASSETS` en `sw.js`.

**Al cambiar CSS, JS o imágenes:** incrementa `CACHE_NAME` en `sw.js`. Esos
archivos se sirven primero desde la caché y, sin ese cambio, los usuarios
seguirían viendo la versión anterior.

**Al cambiar cualquier parte de la app:** regenera la versión de un solo archivo
con `python3 scripts/build_standalone.py`. No la edites a mano.

## Fuera de alcance

El prototipo no incluye backend, autenticación ni base de datos. Quedan para la
fase de MVP.
