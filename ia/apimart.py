#!/usr/bin/env python3
"""Imágenes y clips con ApiMart. Todo lo que cuesta muestra antes el estimado y no se manda sin --confirmo (ver gasto.py).
  imagen  <id> --prompt "…"                              foto vertical                            (gpt-image-2)
  clip    <id> --desde-imagen <id o archivo> --prompt "…" [--dur 5|10]   la foto se mueve         (wan2.6-i2v-flash)
  veo     <id> --prompt "…"                              video de 8 s desde cero: mucho más caro  (veo3.1-fast)
  saldo                                                  lo que queda en la cuenta (gratis)
  retomar <id>                                           baja algo que ya se pagó y no se llegó a bajar (gratis)
Los archivos quedan en ia/medios/<id>.png o .mp4. Si ya existe, no se pide de nuevo.
Reglas: un pedido enviado NUNCA se reenvía solo (podría cobrarse dos veces) y una descarga que falla se retoma, no se vuelve a generar."""
import argparse, base64, json, mimetypes, os, sys, time, urllib.error, urllib.request, uuid
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gasto
from gasto import PRECIOS, RAIZ

API = os.environ.get("APIMART_URL", "https://api.apimart.ai/v1")
MEDIOS = os.path.join(RAIZ, "ia", "medios")
TAREAS = os.path.join(MEDIOS, "tareas.jsonl")
NEGATIVO = "text, letters, subtitles, logo, watermark, deformed hands, extra fingers, morphing, camera cut"
PAUSA = float(os.environ.get("APIMART_PAUSA", "8"))


class Rechazado(Exception): pass


def _pedir(metodo, ruta, datos=None, tipo="application/json"):
    q = urllib.request.Request(API + ruta, data=datos, method=metodo, headers={"Authorization": "Bearer " + gasto.clave("APIMART_API_KEY"), "Content-Type": tipo, "User-Agent": "kit-editor-reels"})
    try:
        with urllib.request.urlopen(q, timeout=180) as r: return json.loads(r.read())
    except urllib.error.HTTPError as e:
        t = e.read().decode(errors="replace")[:400]
        if e.code < 500: raise Rechazado(f"ApiMart dijo que no ({e.code}): {t}")
        raise ConnectionError(f"{e.code} {t}")


def _ver(ruta, veces=5):
    """Consultas (gratis): estas sí se repiten si falla la red."""
    for i in range(veces):
        try: return _pedir("GET", ruta)
        except (ConnectionError, OSError) as e:
            if i == veces - 1: raise
            time.sleep(PAUSA)


def subir(archivo):
    """Sube una imagen o un audio a ApiMart para usarlo en un pedido (gratis; ApiMart lo borra a los 3 días)."""
    audio = archivo.lower().endswith((".mp3", ".wav", ".m4a"))
    mime, b = mimetypes.guess_type(archivo)[0] or "application/octet-stream", uuid.uuid4().hex
    with open(archivo, "rb") as f: cuerpo = f"--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"archivo{os.path.splitext(archivo)[1]}\"\r\nContent-Type: {mime}\r\n\r\n".encode() + f.read() + f"\r\n--{b}--\r\n".encode()
    j = _pedir("POST", f"/uploads/{'audios' if audio else 'images'}?retention_days=3", cuerpo, f"multipart/form-data; boundary={b}")
    return j.get("url") or j["data"]["url"]


def _bajar(url, sale):
    for i in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "kit-editor-reels"}), timeout=300) as r, open(sale + ".parte", "wb") as f:
                while True:
                    p = r.read(1 << 16)
                    if not p: break
                    f.write(p)
            if os.path.getsize(sale + ".parte") > 2000: os.replace(sale + ".parte", sale); return
        except OSError: pass
        time.sleep(PAUSA)
    sys.exit(f"Ya está pago pero no se pudo bajar. NO lo generes de nuevo: probá más tarde con  ./kit retomar {os.path.splitext(os.path.basename(sale))[0]}")


def _esperar(tarea, ref, sale):
    t0 = time.time()
    while True:
        d = _ver(f"/tasks/{tarea}")["data"]
        if d.get("status") in ("completed", "failed"): break
        if time.time() - t0 > 3600: sys.exit(f"Sigue en cola después de una hora (ya está enviado: no lo mandes de nuevo). Más tarde: ./kit retomar {os.path.splitext(os.path.basename(sale))[0]}")
        time.sleep(PAUSA)
    if d["status"] == "failed":
        gasto.cerrar(ref, d.get("cost") or 0, "falló")
        sys.exit(f"ApiMart no pudo hacerlo: {json.dumps(d.get('error', ''), ensure_ascii=False)[:300]}\nCobrado: US$ {float(d.get('cost') or 0):.3f}. Cambiá el pedido antes de probar otra vez.")
    gasto.cerrar(ref, d.get("cost"), "listo", tarea=tarea)
    r = d["result"]; u = (r.get("videos") or r.get("images"))[0]["url"]
    _bajar(u[0] if isinstance(u, list) else u, sale)
    print(f"LISTO: {os.path.relpath(sale, RAIZ)} · cobrado US$ {float(d.get('cost') or 0):.3f} · gastado en total US$ {gasto.gastado():.2f}")


def generar(ident, sale, ruta, que, usd, confirmo, armar):
    """armar() devuelve el pedido; recién se llama (y recién se sube algo) después de autorizar."""
    if os.path.exists(sale): print(f"YA EXISTE {os.path.relpath(sale, RAIZ)}: no se paga de nuevo (para otra toma, usá otro id)"); return
    os.makedirs(MEDIOS, exist_ok=True)
    ref = gasto.autorizar("ApiMart", ident, que, usd, confirmo)
    try: cuerpo = armar()
    except BaseException as e: gasto.cerrar(ref, 0, "no se mandó"); sys.exit(f"No se pudo preparar el pedido (no se gastó nada): {e}")
    try: tarea = _pedir("POST", ruta, json.dumps(cuerpo).encode())["data"][0]["task_id"]
    except Rechazado as e: gasto.cerrar(ref, 0, "rechazado"); sys.exit(str(e))
    except Exception as e: gasto.cerrar(ref, None, "sin respuesta"); sys.exit(f"ApiMart no contestó ({e}). Puede haberse cobrado: mirá ./kit saldo antes de insistir. No se reenvía solo.")
    with open(TAREAS, "a", encoding="utf-8") as f: f.write(json.dumps({"id": ident, "tarea": tarea, "ref": ref, "sale": os.path.relpath(sale, RAIZ)}) + "\n")
    print(f"ENVIADO {ident}. Tarda unos minutos…", flush=True)
    _esperar(tarea, ref, sale)


def archivo_de(x, ext=".png"):
    for a in (x, os.path.join(RAIZ, x), os.path.join(MEDIOS, x), os.path.join(MEDIOS, x + ext)):
        if os.path.isfile(a): return a
    sys.exit(f"No encuentro la imagen «{x}»")


def i2v(ident, imagen, prompt, dur, confirmo, audio=None, negativo=NEGATIVO, que=None):
    """Un clip desde una foto (wan2.6-i2v-flash, 720p). Con audio, la boca sigue a esa voz."""
    usd = (PRECIOS["hablar_por_segundo"] if audio else PRECIOS["clip_por_segundo"]) * dur
    def armar():
        c = {"model": "wan2.6-i2v-flash", "prompt": prompt, "negative_prompt": negativo, "image_urls": [subir(imagen)], "resolution": "720p", "duration": dur, "prompt_extend": False, "shot_type": "single", "watermark": False}
        if audio: c["audio_url"] = subir(audio)
        else: c["audio"] = False   # sin esto inventa sonido y cobra el doble
        return c
    generar(ident, os.path.join(MEDIOS, ident + ".mp4"), "/videos/generations", que or f"clip de {dur} s", usd, confirmo, armar)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); s = p.add_subparsers(dest="c", required=True)
    for c in ("imagen", "clip", "veo"):
        q = s.add_parser(c); q.add_argument("id"); q.add_argument("--prompt", required=True); q.add_argument("--confirmo", type=float)
        if c == "clip": q.add_argument("--desde-imagen", required=True); q.add_argument("--dur", type=int, default=5, choices=(5, 10))
        if c == "imagen": q.add_argument("--parecida-a", help="foto que sirve de referencia (la misma persona o el mismo lugar)")
    s.add_parser("saldo"); s.add_parser("retomar").add_argument("id")
    a = p.parse_args()
    if a.c == "saldo": d = _ver("/user/balance"); print(f"SALDO en ApiMart: US$ {float(d.get('remain_balance') or 0):.2f}")
    elif a.c == "imagen":
        def armar():
            c = {"model": "gpt-image-2", "prompt": a.prompt + " No text, no letters, no logos, no brand names, no watermark.", "size": "9:16", "n": 1, "resolution": "2k"}
            if a.parecida_a:
                r = archivo_de(a.parecida_a); c["image_urls"] = [f"data:{mimetypes.guess_type(r)[0]};base64," + base64.b64encode(open(r, "rb").read()).decode()]
            return c
        generar(a.id, os.path.join(MEDIOS, a.id + ".png"), "/images/generations", "una imagen", PRECIOS["imagen"], a.confirmo, armar)
    elif a.c == "clip": i2v(a.id, archivo_de(a.desde_imagen), a.prompt, a.dur, a.confirmo)
    elif a.c == "veo": generar(a.id, os.path.join(MEDIOS, a.id + ".mp4"), "/videos/generations", "un video de 8 s con Veo", PRECIOS["veo_por_clip"], a.confirmo, lambda: {"model": "veo3.1-fast", "prompt": a.prompt, "duration": 8, "aspect_ratio": "9:16"})
    elif a.c == "retomar":
        t = [json.loads(l) for l in open(TAREAS, encoding="utf-8")] if os.path.exists(TAREAS) else []
        t = next((x for x in reversed(t) if x["id"] == a.id), None) or sys.exit(f"No hay ningún pedido con el id «{a.id}»")
        sale = os.path.join(RAIZ, t["sale"])
        print("Ya está bajado.") if os.path.exists(sale) else _esperar(t["tarea"], t["ref"], sale)


if __name__ == "__main__": main()
