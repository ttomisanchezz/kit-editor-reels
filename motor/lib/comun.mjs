// Cosas comunes: rutas, configuración del libro, texto del guion y comandos.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const FPS = 30;
export const leerJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch (e) { throw new Error(`no puedo leer ${path.relative(RAIZ, f)}: ${e.message}`); } };

/** «mi-reel», «reels/mi-reel» o «formatos/quiz» → la carpeta que tiene el reel.json. */
export function carpetaDe(nombre) {
  for (const c of [path.resolve(nombre), path.join(RAIZ, nombre), path.join(RAIZ, 'reels', nombre), path.join(RAIZ, 'formatos', nombre), path.join(RAIZ, nombre, 'reel')]) if (fs.existsSync(path.join(c, 'reel.json'))) return c;
  throw new Error(`no encuentro el reel «${nombre}» (tiene que haber un reels/${nombre}/reel.json)`);
}
export function cargarReel(nombre, prueba) {
  const dir = carpetaDe(nombre), reel = leerJson(path.join(dir, 'reel.json')), archivoLibro = path.join(RAIZ, reel.ebook ?? 'config/ebook.json');
  if (!fs.existsSync(archivoLibro)) throw new Error(`falta ${path.relative(RAIZ, archivoLibro)} (lo crea instalar.sh)`);
  const libro = leerJson(archivoLibro), paginas = path.join(RAIZ, libro.carpeta_paginas ?? 'paginas'), id = path.basename(dir) === 'reel' ? path.basename(path.dirname(dir)) : path.basename(dir);
  if (!fs.existsSync(path.join(paginas, 'indice.json'))) throw new Error(`todavía no están las páginas del libro: corré ./kit paginas${reel.ebook ? ` ${reel.ebook}` : ''}`);
  return { dir, id, reel, libro, paginas, prueba, indice: leerJson(path.join(paginas, 'indice.json')), voz: path.join(dir, prueba ? 'voz-prueba' : 'voz'), trabajo: path.join(dir, prueba ? 'trabajo-prueba' : 'trabajo'), salida: path.join(dir, prueba ? 'salida-prueba' : 'salida') };
}

// ── texto ──
export const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/n\u0303/g, 'ñ').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
/** Una frase → palabras: { p: con sus signos, t: limpia (subtítulo), n: para comparar, clave: si estaba entre *asteriscos*, f: número de frase }. */
export function palabrasDe(frase, f = 0) {
  let abierta = false;
  const sal = [];
  for (const tok of frase.split(/\s+/).filter(Boolean)) {
    let clave = abierta, limpio = '';
    for (const ch of tok) { if (ch === '*') { abierta = !abierta; if (abierta) clave = true; } else limpio += ch; }
    const t = limpio.replace(/^[¿¡"«“(—–-]+|[.,:;!?»”")…—–-]+$/g, '');
    if (norm(t)) sal.push({ p: limpio, t, n: norm(t), clave, f });
  }
  return sal;
}
export const textoVoz = (frases) => frases.join(' ').replace(/\*/g, '').replace(/\s+/g, ' ').trim();

// ── comandos ──
export function correr(bin, args, op = {}) {
  const r = spawnSync(bin, args, { encoding: 'utf8', maxBuffer: 1 << 29, ...op });
  if (r.error) throw new Error(`no pude correr ${bin}: ${r.error.message} (¿corriste instalar.sh?)`);
  if (r.status) throw new Error(`${bin} falló: ${String(r.stderr ?? '').slice(-900)}`);
  return r;
}
export const duracionDe = (a) => Number(correr('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', a]).stdout.trim());
export const python = () => process.env.PYTHON || ['.venv/bin/python3', '.venv/Scripts/python.exe'].map((x) => path.join(RAIZ, x)).find((x) => fs.existsSync(x)) || 'python3';
