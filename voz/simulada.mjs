// VOZ SIMULADA (gratis): un tono por palabra, al ritmo de una voz real (unas 3 palabras por segundo, con sus pausas). Sirve para ver los tiempos, los textos y los cortes
// antes de gastar en ElevenLabs. No se publica: queda en voz-prueba/ y el video sale con «PRUEBA» en el nombre.
import fs from 'node:fs';
import path from 'node:path';
import { correr, textoVoz } from '../motor/lib/comun.mjs';
import { escribirWav } from '../motor/lib/voz-limpia.mjs';

export function simular(R) {
  const SR = 48000, texto = textoVoz(R.reel.voz), toks = texto.split(' '), partes = [], palabras = [];
  let t = 0.2;
  toks.forEach((tok, i) => {
    const letras = tok.replace(/[^\p{L}\p{N}]/gu, '').length, dura = 0.1 + letras * 0.045;
    partes.push({ t, dura, f: 170 + (i % 5) * 24 });
    palabras.push({ texto: tok, desde: +t.toFixed(3), hasta: +(t + dura).toFixed(3) });
    t += dura + (/[.?!…]$/.test(tok) ? 0.45 : /[,:;]$/.test(tok) ? 0.22 : 0.04);
  });
  const x = new Float32Array(Math.round(t * SR));
  for (const p of partes) {
    const o = Math.round(p.t * SR), n = Math.round(p.dura * SR);
    for (let i = 0; i < n; i++) { const u = i / SR; x[o + i] = 0.2 * Math.min(1, u / 0.015, (p.dura - u) / 0.015) * (Math.sin(2 * Math.PI * p.f * u) + 0.4 * Math.sin(4 * Math.PI * p.f * u)); }
  }
  fs.mkdirSync(R.voz, { recursive: true });
  const wav = path.join(R.voz, 'voz.wav');
  escribirWav(wav, x);
  correr('ffmpeg', ['-y', '-v', 'error', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '128k', path.join(R.voz, 'voz.mp3')]);
  fs.rmSync(wav);
  fs.writeFileSync(path.join(R.voz, 'voz.json'), JSON.stringify({ simulada: true, texto, palabras }, null, 1));
}
