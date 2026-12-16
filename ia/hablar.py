#!/usr/bin/env python3
"""EL AVATAR QUE HABLA: una cara (foto) mueve la boca con un pedazo de la voz YA grabada del reel.
  hablar.py <id> --reel mi-reel --cara <id o archivo> --desde 0 --dur 5 [--persona "The woman"] [--idioma "Argentine Spanish"] [--confirmo 0.17]
Antes: la voz real del reel (./kit voz) y ./kit hacer mi-reel --plan, que deja la voz limpia en reels/mi-reel/trabajo/voz.wav.
--desde = el segundo de esa voz en el que empieza a hablar. Al terminar dice qué poner en la escena."""
import argparse, json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import apimart
from gasto import RAIZ

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument("id"); p.add_argument("--reel", required=True); p.add_argument("--cara", required=True)
p.add_argument("--desde", type=float, default=0); p.add_argument("--dur", type=int, default=5, choices=(5, 10))
p.add_argument("--persona", default="The person"); p.add_argument("--idioma", default="Spanish"); p.add_argument("--confirmo", type=float)
a = p.parse_args()
d = os.path.join(RAIZ, "reels", re.sub(r"^reels[/\\]", "", a.reel).strip("/\\"))
voz, datos = os.path.join(d, "trabajo", "voz.wav"), os.path.join(d, "voz", "voz.json")
if not os.path.exists(datos): sys.exit(f"Ese reel todavía no tiene voz real. Primero: ./kit voz {a.reel}")
if not os.path.exists(voz): sys.exit(f"Falta la voz limpia: corré  ./kit hacer {a.reel} --plan  (gratis)")
cara = apimart.archivo_de(a.cara)
os.makedirs(apimart.MEDIOS, exist_ok=True)
tramo = os.path.join(apimart.MEDIOS, a.id + "-voz.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a.desde), "-t", str(a.dur), "-i", voz, "-af", f"apad=whole_dur={a.dur}", "-ar", "44100", "-ac", "1", "-b:a", "192k", tramo], check=True)
apimart.i2v(a.id, cara,
    f"Authentic vertical selfie video. {a.persona} holds the phone at arm's length and talks to the camera like telling a friend something useful, speaking {a.idioma}. The mouth opens and closes clearly, "
    "articulating every word in accurate lip sync with the audio. Relaxed natural mouth shapes, not exaggerated. Natural eyebrow movement, small head nods, blinking, slight hand-held shake. "
    "Same place, same clothes. One continuous shot, no cuts, no text.",
    a.dur, a.confirmo, audio=tramo, negativo="closed mouth, still face, frozen smile, text, subtitles, logo, deformed teeth", que=f"avatar que habla, {a.dur} s")
print("En la escena que dice esa parte:  \"fondo\": " + json.dumps({"k": "clip", "archivo": f"ia/medios/{a.id}.mp4", "sincro": a.desde}))
print("MIRÁ LA BOCA antes de usarlo: ./kit cuadros <reel> con varios segundos seguidos de esa escena. Si queda quieta o deforma los dientes, no sirve.")
