#!/usr/bin/env python3
"""Pasa el PDF del libro a imágenes y guarda dónde está cada palabra (así se puede resaltar un texto con solo escribirlo).
  paginas.py [config/ebook.json]          hace paginas/p001.jpg…, paginas/indice.json y paginas/texto.txt
  paginas.py --buscar "una frase"         dice en qué página está"""
import json, os, re, sys, unicodedata
import pypdfium2 as pdfium
import pypdfium2.raw as raw
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANCHO = 1440


def norm(s): return re.sub(r"[^\w]|_", "", "".join(c for c in unicodedata.normalize("NFD", s.lower()) if not unicodedata.combining(c)))


def libro(ruta="config/ebook.json"):
    with open(os.path.join(RAIZ, ruta), encoding="utf-8-sig") as f: return json.load(f)


def palabras_de(pag):
    """[[palabra, x0, y0, x1, y1], …] en fracciones de la página, con el (0, 0) arriba a la izquierda."""
    W, H = pag.get_size(); tp = pag.get_textpage(); sal, w = [], None
    for i in range(tp.count_chars()):
        c = chr(raw.FPDFText_GetUnicode(tp, i))
        if c.isspace() or c in "\x00￾­":
            if w: sal.append(w); w = None
            continue
        l, b, r, t = tp.get_charbox(i, loose=True)
        if w and (l < w[3] * W - W * 0.05 or abs((1 - t / H) - w[2]) > 0.03): sal.append(w); w = None   # cambió de renglón sin espacio
        if not w: w = [c, l / W, 1 - t / H, r / W, 1 - b / H]
        else: w = [w[0] + c, min(w[1], l / W), min(w[2], 1 - t / H), max(w[3], r / W), max(w[4], 1 - b / H)]
    if w: sal.append(w)
    return [[x[0], *[round(v, 4) for v in x[1:]]] for x in sal]


def hacer(ruta):
    d = libro(ruta); pdf = os.path.join(RAIZ, d["pdf"]); carpeta = os.path.join(RAIZ, d.get("carpeta_paginas", "paginas"))
    if not os.path.exists(pdf): sys.exit(f"No encuentro el PDF «{d['pdf']}». Copialo a esta carpeta y poné su nombre en {ruta} → \"pdf\".")
    os.makedirs(carpeta, exist_ok=True)
    doc = pdfium.PdfDocument(pdf); idx = {"total": len(doc), "paginas": {}}; texto = []; vacias = 0
    for i, pag in enumerate(doc, 1):
        im = pag.render(scale=ANCHO / pag.get_size()[0]).to_pil().convert("RGB"); im.save(os.path.join(carpeta, f"p{i:03d}.jpg"), quality=90)
        ps = palabras_de(pag); vacias += not ps
        idx["paginas"][str(i)] = {"w": im.width, "h": im.height, "palabras": ps}
        texto.append(f"===== PÁGINA {i} =====\n{pag.get_textpage().get_text_range().strip()}\n")
    with open(os.path.join(carpeta, "indice.json"), "w", encoding="utf-8", newline="\n") as f: json.dump(idx, f, ensure_ascii=False)
    with open(os.path.join(carpeta, "texto.txt"), "w", encoding="utf-8", newline="\n") as f: f.write("\n".join(texto).replace("\r\n", "\n"))
    print(f"LISTO: {len(doc)} páginas en {os.path.relpath(carpeta, RAIZ)} (imágenes y texto.txt)")
    if vacias > len(doc) / 2: print("AVISO: casi todas las páginas son imágenes sin texto (PDF escaneado). Para resaltar, hay que dar la zona a mano: \"resalta\": [{ \"r\": [x0, y0, x1, y1] }], en fracciones de la página.")


def buscar(frase):
    with open(os.path.join(RAIZ, libro().get("carpeta_paginas", "paginas"), "indice.json"), encoding="utf-8") as f: idx = json.load(f)
    q, n = [norm(x) for x in frase.split() if norm(x)], 0
    for num, p in idx["paginas"].items():
        w = [(norm(x[0]), x) for x in p["palabras"] if norm(x[0])]
        for k in range(len(w) - len(q) + 1):
            if all(w[k + j][0] == q[j] for j in range(len(q))):
                n += 1; print(f"página {num}: …{' '.join(x[1][0] for x in w[max(0, k - 5):k + len(q) + 8])}…  (altura {w[k][1][2]:.2f})")
    if not n: print("No está tal cual. Probá con menos palabras (buscá también en paginas/texto.txt).")


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "--buscar": buscar(" ".join(sys.argv[2:]))
    else: hacer(sys.argv[1] if len(sys.argv) > 1 else "config/ebook.json")
