#!/usr/bin/env python3
"""
Genera en sw.js la lista ASSETS y CACHE_NAME a partir de los archivos reales.

CACHE_NAME lleva un hash del contenido de todos los assets: cualquier cambio en
JS, CSS, HTML o datos produce un nombre de caché nuevo, sin subir versiones a mano.

Uso:
  python scripts/build_sw.py          # reescribe sw.js
  python scripts/build_sw.py --check  # falla si sw.js no está al día
"""

import hashlib, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SW   = ROOT / "sw.js"
BLOCK_RE = re.compile(r"// <build:assets>.*?// </build:assets>\n", re.S)

FIJOS = ["index.html", "dataset_final.json", "manifest.webmanifest",
         "css/styles.css", "img/RxLogo.png"]


def lista_assets():
    js = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / "js").rglob("*.js"))
    # app.js primero y el resto en orden alfabético: el orden no afecta al hash ni al caché
    return ["./"] + FIJOS + js


def hash_contenido(assets):
    h = hashlib.sha1()
    for a in assets:
        if a == "./":
            continue
        h.update(a.encode())
        h.update((ROOT / a).read_bytes())
    return h.hexdigest()[:10]


def bloque():
    assets = lista_assets()
    items = "".join(f"  '{a}',\n" for a in assets)
    return ("// <build:assets> — generado por scripts/build_sw.py; no editar a mano\n"
            f"const CACHE_NAME = 'fichaRx-{hash_contenido(assets)}';\n"
            f"const ASSETS = [\n{items}];\n"
            "// </build:assets>\n")


def generar():
    actual = SW.read_text(encoding="utf-8")
    if not BLOCK_RE.search(actual):
        raise ValueError("sw.js no contiene el bloque // <build:assets>")
    return BLOCK_RE.sub(lambda _: bloque(), actual)


if __name__ == "__main__":
    nuevo = generar()
    if "--check" in sys.argv:
        if nuevo != SW.read_text(encoding="utf-8"):
            sys.exit("sw.js está desactualizado: ejecuta python3 scripts/build_sw.py")
        print("sw.js al día")
    else:
        SW.write_text(nuevo, encoding="utf-8")
        print("sw.js actualizado")
