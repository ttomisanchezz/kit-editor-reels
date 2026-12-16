#!/usr/bin/env python3
"""LA VOZ con ElevenLabs. Pide todo el guion en una sola toma, con el tiempo de cada letra (de ahí sale el subtítulo palabra por palabra).
  voz.py <reel> [--confirmo X]      muestra caracteres y estimado; con --confirmo la pide
  voz.py <reel> --otra-toma         pide otra vez el mismo texto (si la primera sonó mal)
  voz.py voces [--biblioteca]       lista voces para elegir, con un link para escucharlas (gratis)
La voz y sus ajustes salen de config/ebook.json → "voz". Las grabaciones pagas no se borran: quedan en reels/<reel>/voz/grabaciones/ y el mismo texto con la misma voz no se paga dos veces."""
import argparse, base64, hashlib, json, os, re, shutil, sys, time, urllib.error, urllib.parse, urllib.request
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(RAIZ, "ia"))
import gasto

API = os.environ.get("ELEVENLABS_URL", "https://api.elevenlabs.io/v1")


def pedir(metodo, ruta, cuerpo=None):
    q = urllib.request.Request(API + ruta, data=json.dumps(cuerpo).encode() if cuerpo else None, method=metodo, headers={"xi-api-key": gasto.clave("ELEVENLABS_API_KEY"), "Content-Type": "application/json", "User-Agent": "kit-editor-reels"})
    with urllib.request.urlopen(q, timeout=180) as r: return json.loads(r.read()), {k.lower(): v for k, v in r.headers.items()}


def voces(biblioteca, idioma):
    try: d, _ = pedir("GET", f"/shared-voices?{urllib.parse.urlencode({'page_size': 40, 'language': idioma, 'sort': 'trending'})}" if biblioteca else "/voices")
    except urllib.error.HTTPError as e: sys.exit(f"ElevenLabs dijo que no ({e.code}): {e.read().decode(errors='replace')[:300]}")
    for v in d["voices"]:
        l = v.get("labels") or v
        print(f"{v['voice_id']}  {v['name']}  ·  {l.get('gender', '')} {l.get('age', '')} {l.get('accent', '')} {l.get('use_case', '')}\n    escuchar: {v.get('preview_url', '')}")
    print('\nElegí una y poné su id en config/ebook.json → "voz" → "id".')


def palabras_de(al):
    """Del tiempo de cada letra al tiempo de cada palabra."""
    sal, w = [], None
    for c, a, b in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
        if c.isspace():
            if w: sal.append(w); w = None
            continue
        w = w or {"texto": "", "desde": None, "hasta": None}
        w["texto"] += c
        if c.isalnum(): w["desde"] = a if w["desde"] is None else w["desde"]; w["hasta"] = b
    if w: sal.append(w)
    return [x for x in sal if x["desde"] is not None]


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("reel"); p.add_argument("--confirmo", type=float); p.add_argument("--otra-toma", action="store_true"); p.add_argument("--biblioteca", action="store_true")
    a = p.parse_args()
    libro = gasto.leer("config/ebook.json")
    if a.reel == "voces": return voces(a.biblioteca, libro.get("idioma", "es"))
    d = os.path.join(RAIZ, "reels", re.sub(r"^reels[/\\]", "", a.reel).strip("/\\"))
    if not os.path.exists(os.path.join(d, "reel.json")): sys.exit(f"No encuentro reels/{a.reel}/reel.json (los de formatos/ y ejemplo/ son para probar gratis: copialos con ./kit nuevo)")
    v = libro.get("voz") or {}
    if not v.get("id"): sys.exit('Falta elegir la voz: ./kit voces --biblioteca, y poné el id en config/ebook.json → "voz" → "id".')
    with open(os.path.join(d, "reel.json"), encoding="utf-8-sig") as f: texto = re.sub(r"\s+", " ", " ".join(json.load(f)["voz"]).replace("*", "")).strip()
    if re.search(r"\d", texto): sys.exit("El guion tiene números en cifras: escribilos en letras («treinta», no «30») antes de pedir la voz. No se gastó nada.")
    if len(texto) > 1500: sys.exit(f"El guion tiene {len(texto)} caracteres: es demasiado para un reel (30 segundos son unos 450). No se gastó nada.")
    modelo, ajustes = v.get("modelo", "eleven_multilingual_v2"), v.get("ajustes") or {}
    huella = hashlib.sha1(json.dumps([texto, v["id"], modelo, ajustes], ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:10]
    guarda = os.path.join(d, "voz", "grabaciones"); os.makedirs(guarda, exist_ok=True)
    hechas = sorted(f[:-5] for f in os.listdir(guarda) if f.startswith(huella) and f.endswith(".json"))
    if hechas and not a.otra_toma: base = hechas[-1]; print("Esta voz ya está pedida: se usa la que está guardada (no cuesta nada).")
    else:
        usd = len(texto) / 1000 * gasto.PRECIOS["elevenlabs_por_1000_caracteres"]
        ref = gasto.autorizar("ElevenLabs", a.reel, f"voz de {len(texto)} caracteres", usd, a.confirmo)
        try: r, cab = pedir("POST", f"/text-to-speech/{v['id']}/with-timestamps?output_format=mp3_44100_128", {"text": texto, "model_id": modelo, **({"voice_settings": ajustes} if ajustes else {})})
        except urllib.error.HTTPError as e:
            gasto.cerrar(ref, 0 if e.code < 500 else None, f"error {e.code}"); sys.exit(f"ElevenLabs dijo que no ({e.code}): {e.read().decode(errors='replace')[:300]}")
        except Exception as e: gasto.cerrar(ref, None, "sin respuesta"); sys.exit(f"ElevenLabs no contestó ({e}). Puede haberse cobrado: mirá tu cuenta antes de insistir.")
        base = f"{huella}-{len(hechas) + 1}"
        with open(os.path.join(guarda, base + ".mp3"), "wb") as f: f.write(base64.b64decode(r["audio_base64"]))
        with open(os.path.join(guarda, base + ".json"), "w", encoding="utf-8") as f: json.dump({"simulada": False, "texto": texto, "voz": v.get("nombre") or v["id"], "fecha": time.strftime("%Y-%m-%d %H:%M"), "palabras": palabras_de(r["alignment"])}, f, ensure_ascii=False, indent=1)
        cob = cab.get("character-cost")
        gasto.cerrar(ref, int(cob) / 1000 * gasto.PRECIOS["elevenlabs_por_1000_caracteres"] if cob and cob.isdigit() else None, "listo", caracteres=len(texto), cobrados=cob)
        print(f"VOZ LISTA: {len(texto)} caracteres (cobrados {cob or '?'}) · gastado en total US$ {gasto.gastado():.2f}")
    for e in (".mp3", ".json"): shutil.copyfile(os.path.join(guarda, base + e), os.path.join(d, "voz", "voz" + e))
    print(f"Escuchala: reels/{os.path.basename(d)}/voz/voz.mp3   ·   Siguiente paso (gratis): ./kit hacer {os.path.basename(d)}")


if __name__ == "__main__": main()
