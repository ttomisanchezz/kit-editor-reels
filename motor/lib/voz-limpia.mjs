// Deja la voz lista para el reel y corre los tiempos de las palabras igual que el audio:
//   1) corta lo que la voz siga diciendo después de la última palabra;
//   2) recorta toda pausa de más de 0,25 s a 0,20 s (con un fundido de 6 ms en cada unión, sin «tic»);
//   3) hace que la primera palabra suene a 0,06 s.
// insertarHuecos agrega después los silencios pedidos a propósito (la cuenta del quiz).
import fs from 'node:fs';
import { correr } from './comun.mjs';

const SR = 48000, PASO = 480, UMBRAL = -34, PAUSA_MAX = 0.25, PAUSA = 0.2, INICIO = 0.06, FUNDIDO = Math.round(0.006 * SR);

export function leerMono(archivo) {
  const b = correr('ffmpeg', ['-v', 'error', '-i', archivo, '-map', '0:a', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { encoding: 'buffer' }).stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength - (b.byteLength % 4)));
}
export function escribirWav(archivo, x) {
  const n = x.length, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(archivo, b);
}
// La energía cada 10 ms, en dB por debajo del pico de la voz: así el umbral sirve para una voz fuerte o una baja.
function energia(x) {
  const db = [];
  for (let i = 0; i + PASO <= x.length; i += PASO) { let s = 0; for (let j = 0; j < PASO; j++) s += x[i + j] * x[i + j]; db.push(10 * Math.log10(s / PASO + 1e-12)); }
  const fuerte = [...db].sort((a, b) => a - b)[Math.floor(db.length * 0.95)] ?? 0;
  return db.map((d) => d - fuerte);
}
function silencios(db) {
  const sal = [];
  let ini = -1;
  for (let i = 0; i <= db.length; i++) { const callado = i < db.length && db[i] < UMBRAL; if (callado && ini < 0) ini = i; if (!callado && ini >= 0) { sal.push({ a: ini / 100, b: i / 100 }); ini = -1; } }
  return sal;
}
// Saca los rangos [{ a, b }] (segundos) y devuelve el audio y el mapa tiempo viejo → tiempo nuevo.
function cortar(x, rangos) {
  const rs = rangos.filter((r) => r.b > r.a).sort((p, q) => p.a - q.a), piezas = [];
  let cur = 0;
  for (const r of rs) { const a = Math.round(r.a * SR), b = Math.min(x.length, Math.round(r.b * SR)); if (a > cur) piezas.push([cur, a]); cur = Math.max(cur, b); }
  if (cur < x.length) piezas.push([cur, x.length]);
  const sal = new Float32Array(piezas.reduce((s, [a, b]) => s + b - a, 0));
  let o = 0;
  for (const [a, b] of piezas) {
    sal.set(x.subarray(a, b), o);
    const n = Math.min(FUNDIDO, Math.floor((b - a) / 2));
    for (let i = 0; i < n; i++) { if (a > 0) sal[o + i] *= i / n; if (b < x.length) sal[o + b - a - 1 - i] *= i / n; }
    o += b - a;
  }
  return { x: sal, mapa: (t) => t - rs.reduce((s, r) => s + (t >= r.b ? r.b - r.a : t > r.a ? t - r.a : 0), 0) };
}

export function limpiarVoz({ origen, palabras, salida }) {
  const x = leerMono(origen), dur = x.length / SR, sil = silencios(energia(x)), ultima = palabras.at(-1).hasta;
  const primera = sil[0]?.a === 0 ? sil[0].b : 0, finSil = sil.find((s) => s.b > ultima - 0.03 && s.a < ultima + 0.4), fin = Math.min(dur, (finSil ? Math.max(finSil.a, ultima - 0.05) : ultima + 0.05) + 0.08);
  const largas = sil.filter((s) => s.a > primera && s.b < fin && s.b - s.a > PAUSA_MAX);
  // del lado de la palabra anterior se dejan 0,13 s (ahí vive la cola de la «s»); del lado de la que sigue, el resto
  const quita = [...largas.map((s) => ({ a: s.a + 0.13, b: s.b - (PAUSA - 0.13) })), { a: fin, b: dur }];
  if (primera > INICIO) quita.push({ a: 0, b: primera - INICIO });
  const p = cortar(x, quita);
  const f = Math.min(Math.round(0.025 * SR), p.x.length);
  for (let i = 0; i < f; i++) p.x[p.x.length - 1 - i] *= i / f;
  escribirWav(salida, p.x);
  return { palabras: palabras.map((w) => ({ ...w, desde: Math.max(0, p.mapa(w.desde)), hasta: p.mapa(w.hasta) })), recortadas: largas.length, quitado: largas.reduce((s, q) => s + q.b - q.a - PAUSA, 0) };
}

/** puntos = [{ nombre, t (cuándo termina la palabra de antes), dura }]: mete `dura` segundos de silencio en la pausa que sigue a esa palabra. */
export function insertarHuecos(wav, puntos) {
  if (!puntos.length) return { lista: [], mapa: (t) => t };
  const x = leerMono(wav), sil = silencios(energia(x));
  const ins = puntos.map((p) => { const s = sil.find((q) => q.b > p.t - 0.02 && q.a < p.t + 0.4 && q.b - q.a >= 0.05); return { ...p, en: s ? Math.max(p.t, (s.a + s.b) / 2) : p.t + 0.05 }; }).sort((a, b) => a.en - b.en);
  const y = new Float32Array(x.length + Math.round(ins.reduce((s, h) => s + h.dura, 0) * SR)), lista = [];
  let leido = 0, escrito = 0, corrido = 0;
  for (const h of ins) {
    const i = Math.round(h.en * SR);
    y.set(x.subarray(leido, i), escrito); escrito += i - leido + Math.round(h.dura * SR); leido = i;
    lista.push({ nombre: h.nombre, desde: h.en + corrido, hasta: h.en + corrido + h.dura }); corrido += h.dura;
  }
  y.set(x.subarray(leido), escrito);
  escribirWav(wav, y);
  return { lista, mapa: (t) => t + ins.reduce((s, h) => s + (t > h.en ? h.dura : 0), 0) };
}
