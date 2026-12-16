#!/usr/bin/env bash
# Instala todo lo que usa el kit y hace el video de ejemplo. Se puede correr las veces que haga falta:  bash instalar.sh
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONUTF8=1
paso() { printf '\n== %s\n' "$1"; }
node_sirve() { command -v node >/dev/null && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ]; }
buscar_python() { for p in python3.12 python3.13 python3.11 python3 python; do command -v "$p" >/dev/null && "$p" -c 'import sys; sys.exit(not (3, 11) <= sys.version_info[:2] <= (3, 13))' 2>/dev/null && { echo "$p"; return; }; done; return 0; }

paso "1 de 5 · Programas: Node, ffmpeg y Python"
if [ "$(uname)" = Darwin ]; then
  for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do if ! command -v brew >/dev/null && [ -x "$b" ]; then eval "$("$b" shellenv)"; fi; done
  if ! command -v brew >/dev/null; then
    echo "Falta Homebrew (el instalador de programas de la Mac). Entrá a https://brew.sh, copiá la línea que aparece arriba de todo, pegala acá en la Terminal"
    echo "y seguí lo que pide. Cuando termine, volvé a correr:  bash instalar.sh"
    exit 1
  fi
  node_sirve || brew install node
  { command -v ffmpeg && command -v ffprobe; } >/dev/null || brew install ffmpeg
  [ -n "$(buscar_python)" ] || brew install python@3.12
fi
node_sirve || { echo "Falta Node 20 o más nuevo: https://nodejs.org"; exit 1; }
{ command -v ffmpeg && command -v ffprobe; } >/dev/null || { echo "Falta ffmpeg: https://ffmpeg.org"; exit 1; }
PYTHON=$(buscar_python)
[ -n "$PYTHON" ] || { echo "Falta Python (de 3.11 a 3.13): https://www.python.org"; exit 1; }
echo "Node $(node --version) · $("$PYTHON" --version) · $(ffmpeg -version | head -1 | cut -d' ' -f1-3)"

paso "2 de 5 · El motor de video (Remotion y su navegador)"
npm ci --no-audit --no-fund
node -e "import('@remotion/renderer').then((r) => r.ensureBrowser())"

paso "3 de 5 · Python: lector de PDF, imágenes y Whisper"
VPY=.venv/bin/python3
[ "$(uname)" = Darwin ] || [ "$(uname)" = Linux ] || VPY=.venv/Scripts/python.exe
[ -x "$VPY" ] || "$PYTHON" -m venv .venv
"$VPY" -m pip install --quiet --disable-pip-version-check -r requirements.txt
echo "Whisper: la primera vez baja el modelo (unos 500 MB)…"
"$VPY" -c "from faster_whisper import WhisperModel; WhisperModel('small', device='cpu', compute_type='int8')"

paso "4 de 5 · Tus archivos (si ya los tenés, no se tocan)"
[ -f config/ebook.json ] || cp config/ebook.plantilla.json config/ebook.json
[ -f .env ] || { cp .env.example .env; chmod 600 .env; }
chmod +x kit
echo "config/ebook.json y .env: listos"

paso "5 de 5 · El video de ejemplo, con voz simulada (gratis)"
./kit paginas ejemplo/ebook.json
./kit probar ejemplo

printf '\n%s\n' "LISTO. Mirá el video: ejemplo/reel/salida-prueba/ejemplo-PRUEBA-9x16.mp4 (la voz son tonos: es una prueba)." \
  "Ahora abrí Claude Code en esta carpeta y decile:  quiero hacer los reels de mi ebook"
