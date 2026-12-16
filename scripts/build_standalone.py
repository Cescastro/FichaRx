#!/usr/bin/env python3
"""
Genera prototipo_standalone.html a partir de la PWA (index.html).

Incrusta CSS, módulos JS, logo y dataset en un solo archivo que se abre con
doble clic, sin servidor. Solo usa la biblioteca estándar.

Uso:
  python scripts/build_standalone.py          # reescribe el standalone
  python scripts/build_standalone.py --check  # falla si no está al día
"""

import base64, json, re, sys
from pathlib import Path

ROOT     = Path(__file__).resolve().parent.parent
OUT_HTML = ROOT / "prototipo_standalone.html"

IMPORT_RE   = re.compile(r"^import\s+\{[^}]*\}\s+from\s+'([^']+)';[ \t]*\n", re.M)
EXPORT_RE   = re.compile(r"^export\s+(?=class|function|const|let|async)", re.M)
TOPLEVEL_RE = re.compile(r"^(?:async\s+)?(?:class|function|const|let)\s+(\w+)", re.M)


def bundle_js(entry):
    """Concatena los módulos en orden de dependencias, sin import/export."""
    visited, partes, nombres = set(), [], {}

    def visitar(path):
        if path in visited:
            return
        visited.add(path)
        codigo = path.read_text(encoding="utf-8")
        for rel in IMPORT_RE.findall(codigo):
            visitar((path.parent / rel).resolve())

        codigo = EXPORT_RE.sub("", IMPORT_RE.sub("", codigo))
        origen = path.relative_to(ROOT).as_posix()
        if re.search(r"^(import|export)\b", codigo, re.M):
            raise ValueError(f"{origen}: sintaxis de import/export no soportada")
        # Todos los módulos comparten un mismo ámbito al concatenarlos
        for nombre in TOPLEVEL_RE.findall(codigo):
            if nombre in nombres:
                raise ValueError(f"'{nombre}' se declara en {nombres[nombre]} y en {origen}")
            nombres[nombre] = origen
        partes.append(f"// ── {origen}\n{codigo.strip()}\n")

    visitar(entry.resolve())
    js = "\n".join(partes)
    if "</script" in js.lower():
        raise ValueError("El JS contiene '</script' y no se puede incrustar")
    return js


def reemplazar(html, buscado, nuevo):
    if buscado not in html:
        raise ValueError(f"index.html ya no contiene: {buscado}")
    return html.replace(buscado, nuevo)


def render():
    html    = (ROOT / "index.html").read_text(encoding="utf-8")
    css     = (ROOT / "css/styles.css").read_text(encoding="utf-8")
    logo    = base64.b64encode((ROOT / "img/RxLogo.png").read_bytes()).decode("ascii")
    dataset = json.loads((ROOT / "dataset_final.json").read_text(encoding="utf-8"))
    # "<\/" es JSON válido y evita que un dato cierre la etiqueta <script>
    datos   = json.dumps(dataset, ensure_ascii=False).replace("</", "<\\/")

    html = reemplazar(html, '<link rel="manifest" href="manifest.webmanifest">\n', "")
    html = reemplazar(html, '<link rel="stylesheet" href="css/styles.css">',
                      f"<style>\n{css}\n</style>")
    html = reemplazar(html, 'src="img/RxLogo.png"', f'src="data:image/png;base64,{logo}"')
    html = reemplazar(
        html, '<script type="module" src="js/app.js"></script>',
        f'<script id="medicamentos-data" type="application/json">\n{datos}\n</script>\n'
        "<script>\n  window.__STANDALONE_DATA__ = "
        "JSON.parse(document.getElementById('medicamentos-data').textContent);\n</script>\n"
        f'<script type="module">\n{bundle_js(ROOT / "js/app.js")}</script>')
    html = reemplazar(html, "<!DOCTYPE html>\n",
                      "<!DOCTYPE html>\n<!-- Generado por scripts/build_standalone.py. No editar a mano. -->\n")

    return html


def build():
    OUT_HTML.write_text(render(), encoding="utf-8")
    return OUT_HTML


if __name__ == "__main__":
    if "--check" in sys.argv:
        if render() != OUT_HTML.read_text(encoding="utf-8"):
            sys.exit("prototipo_standalone.html está desactualizado: ejecuta python3 scripts/build_standalone.py")
        print("standalone al día")
        sys.exit(0)
    out = build()
    print(f"Standalone escrito en: {out.name}  ({out.stat().st_size // 1024} KB)")
