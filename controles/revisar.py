#!/usr/bin/env python3
"""LOS CONTROLES del reel terminado (gratis).  revisar.py <carpeta del reel> [--prueba]
  · formato: 1080×1920 y 1080×1350, 30 cuadros por segundo, misma duración que el plan;
  · audio: −14 LUFS (± 0,5) y pico ≤ −1 dBTP;
  · zona segura: ningún texto queda arriba de y = 230 ni abajo de y = 1500, ni cortado a los costados, ni debajo del subtítulo;
  · lo que se oye es el guion (Whisper, en la compu; con la voz simulada se saltea: son tonos);
  · si usa imágenes o clips de IA, recuerda la etiqueta.
Deja salida/hoja.jpg (un cuadro por segundo, con las líneas de la zona segura) y salida/control.json. Sale con 1 si algo está MAL."""
import difflib, json, os, re, subprocess, sys, unicodedata
from PIL import Image, ImageDraw, ImageFont
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARRIBA, ABAJO, SEGUIDOS = 230, 1500, 12   # un texto cuenta si está fuera 12 cuadros seguidos (0,4 s): las entradas animadas pasan por afuera y no molestan
malos, avisos, bien = [], [], []

U = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve".split()
D = "_ _ _ treinta cuarenta cincuenta sesenta setenta ochenta noventa".split()
C = "_ ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos".split()


def letras(n):
    if n < 30: return U[n]
    if n < 100: return D[n // 10] + (f" y {U[n % 10]}" if n % 10 else "")
    if n == 100: return "cien"
    if n < 1000: return C[n // 100] + (f" {letras(n % 100)}" if n % 100 else "")
    return str(n)


def comparable(s, idioma):
    s = "".join(c for c in unicodedata.normalize("NFD", s.lower()) if not unicodedata.combining(c))
    if idioma == "es": s = re.sub(r"\d+", lambda m: letras(int(m[0])) if len(m[0]) < 4 else m[0], s.replace("%", " por ciento"))
    return re.findall(r"[^\W_]+", s)


def sonda(a):
    j = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate,pix_fmt:format=duration,size", "-of", "json", a], capture_output=True, text=True, check=True).stdout)
    return next(s for s in j["streams"] if s["codec_type"] == "video"), float(j["format"]["duration"]), int(j["format"]["size"])


def audio(a):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", a, "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    r = r[r.rindex("Summary:"):]
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", r)[1]), float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", r)[1])


def zona(archivo):
    with open(archivo, encoding="utf-8") as f: cuadros = json.load(f)
    fuera, tapados = {}, {}
    def sumar(donde, nombre, f, motivo):
        x = donde.setdefault(nombre, {"ult": -9, "n": 0, "max": 0, "en": f, "motivo": motivo})
        x["n"] = x["n"] + 1 if f == x["ult"] + 1 else 1
        x["ult"] = f
        if x["n"] > x["max"]: x["max"], x["en"], x["motivo"] = x["n"], f - x["n"] + 1, motivo
    for f, es in cuadros:
        sub = next((e for e in es if e[0] == "subtitulo"), None)
        for n, x0, y0, x1, y1 in es:
            if y0 < ARRIBA - 4: sumar(fuera, n, f, f"arriba (y = {y0})")
            elif y1 > ABAJO + 4: sumar(fuera, n, f, f"abajo (y = {y1})")
            elif x0 < 16 or x1 > 1064: sumar(fuera, n, f, f"cortado al costado (x de {x0} a {x1})")
            if sub and n != "subtitulo" and min(y1, sub[4]) - max(y0, sub[2]) > 10 and min(x1, sub[3]) - max(x0, sub[1]) > 10: sumar(tapados, n, f, "")
    for n, x in fuera.items():
        if x["max"] >= SEGUIDOS: malos.append(f"zona segura: «{n}» queda {x['motivo']} desde el segundo {x['en'] / 30:.1f}")
    for n, x in tapados.items():
        if x["max"] >= SEGUIDOS: malos.append(f"el subtítulo tapa «{n}» desde el segundo {x['en'] / 30:.1f}")
    if not any(m.startswith(("zona", "el sub")) for m in malos): bien.append(f"zona segura: {len(cuadros)} cuadros medidos, todos los textos entre y = {ARRIBA} e y = {ABAJO} y sin taparse con el subtítulo")


def oir(a, guion, idioma):
    try: from faster_whisper import WhisperModel
    except ImportError: avisos.append("no está Whisper: no se controló lo que se oye (volvé a correr instalar.sh)"); return None
    with open(os.path.join(RAIZ, "config", "ebook.json"), encoding="utf-8-sig") as f: modelo = json.load(f).get("whisper", "small")
    print(f"   escuchando con Whisper ({modelo})…", flush=True)
    segs, _ = WhisperModel(modelo, device="cpu", compute_type="int8").transcribe(a, language=idioma, beam_size=5)
    oido = " ".join(s.text.strip() for s in segs)
    x, y = comparable(" ".join(guion).replace("*", ""), idioma), comparable(oido, idioma)
    m = difflib.SequenceMatcher(None, x, y, autojunk=False); r = m.ratio()
    dif = [f"«{' '.join(x[i:j]) or '—'}» → «{' '.join(y[k:l]) or '—'}»" for t, i, j, k, l in m.get_opcodes() if t != "equal"]
    (bien if r >= 0.95 else avisos if r >= 0.85 else malos).append(f"Whisper oye el guion al {r * 100:.0f} %" + (f" · guion → oído: {'; '.join(dif[:8])}" if dif else ""))
    if dif and r >= 0.85: avisos.append("hay palabras que Whisper oyó distinto: escuchá esas partes (puede ser un error de Whisper o de la voz)")
    return {"coincide": round(r, 3), "oido": oido}


def fuente(tam):
    return ImageFont.truetype(os.path.join(RAIZ, "motor", "fuentes", "AtkinsonHyperlegible-Bold.ttf"), tam)


def hoja(a, dur, sale):
    """Un cuadro por segundo, con el segundo escrito y las dos líneas de la zona segura."""
    W, H, por = 240, 427, 8
    n = max(1, int(dur)); p = subprocess.run(["ffmpeg", "-v", "error", "-i", a, "-vf", f"fps=1:round=down,scale={W}:{H}", "-frames:v", str(n), "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    n = len(p) // (W * H * 3); im = Image.new("RGB", (por * (W + 6), -(-n // por) * (H + 6)), "#333")
    for i in range(n):
        c = Image.frombytes("RGB", (W, H), p[i * W * H * 3:(i + 1) * W * H * 3]); d = ImageDraw.Draw(c)
        for y in (ARRIBA, ABAJO): d.line([(0, y * H // 1920), (W, y * H // 1920)], fill="#ff3b3b")
        d.rectangle([0, 0, 46, 24], fill="black"); d.text((5, 3), f"{i} s", font=fuente(16), fill="white")
        im.paste(c, ((i % por) * (W + 6), (i // por) * (H + 6)))
    im.save(sale, quality=88)


def main():
    d, prueba = os.path.abspath(sys.argv[1]), "--prueba" in sys.argv
    if not os.path.isdir(d): d = os.path.join(RAIZ, "reels", sys.argv[1])
    suf = "-prueba" if prueba else ""; trab, sal = os.path.join(d, "trabajo" + suf), os.path.join(d, "salida" + suf)
    if not os.path.exists(os.path.join(trab, "resumen.json")): sys.exit("Todavía no hay un video para revisar.")
    with open(os.path.join(trab, "resumen.json"), encoding="utf-8") as f: R = json.load(f)
    for a, (w, h) in zip(R["archivos"], ((1080, 1920), (1080, 1350))):
        v, dur, peso = sonda(os.path.join(RAIZ, a)); ok = (v["width"], v["height"], v["r_frame_rate"], v["pix_fmt"]) == (w, h, "30/1", "yuv420p") and abs(dur - R["duracion"]) < 0.1
        (bien if ok else malos).append(f"{os.path.basename(a)}: {v['width']}×{v['height']}, {v['r_frame_rate'].split('/')[0]} cuadros por segundo, {dur:.1f} s, {peso / 1e6:.1f} MB")
    I, pico = audio(os.path.join(RAIZ, R["archivos"][0]))
    (bien if abs(I + 14) <= 0.5 and pico <= -1 else malos).append(f"audio: {I:.1f} LUFS (−14 ± 0,5) y pico {pico:.1f} dBTP (≤ −1)")
    zona(os.path.join(trab, "zona.json"))
    oido = None
    if R["simulada"]: avisos.append("VOZ SIMULADA: es una prueba, no se publica (y no hay nada para que Whisper escuche)")
    else: oido = oir(os.path.join(RAIZ, R["archivos"][0]), R["voz"], R["idioma"])
    if R["usaIA"]: avisos.append("usa imágenes o clips de IA: la etiqueta ya está escrita en el video; al publicarlo, marcá además la opción de contenido hecho con IA de la plataforma")
    hoja(os.path.join(RAIZ, R["archivos"][0]), R["duracion"], os.path.join(sal, "hoja.jpg"))
    with open(os.path.join(sal, "control.json"), "w", encoding="utf-8") as f: json.dump({"ok": not malos, "mal": malos, "avisos": avisos, "bien": bien, "lufs": I, "pico": pico, "whisper": oido}, f, ensure_ascii=False, indent=1)
    print("CONTROLES")
    for t, l in (("ok   ", bien), ("AVISO", avisos), ("MAL  ", malos)):
        for x in l: print(f"  {t} {x}")
    print(f"  Para mirar: {os.path.relpath(os.path.join(sal, 'hoja.jpg'), RAIZ)}  (un cuadro por segundo; las líneas rojas son la zona segura)")
    sys.exit(1 if malos else 0)


if __name__ == "__main__": main()
