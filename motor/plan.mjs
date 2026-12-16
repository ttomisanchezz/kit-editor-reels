// EL PLAN: junta reel.json + la voz y saca los segundos de todo. No renderiza ni gasta nada.
//   1) limpia la voz: recorta las pausas largas y hace que la primera palabra suene enseguida;
//   2) le pone a cada palabra del guion el momento en que la voz la dice;
//   3) cambia cada "@palabra" de reel.json por segundos;
//   4) busca en el libro los textos que se resaltan (si el texto no está en esa página, frena);
//   5) controla lo que ya se puede controlar sin render: palabras prohibidas, trato (tú / vos / usted), ritmo, archivos que faltan.
import fs from 'node:fs';
import path from 'node:path';
import { FPS, RAIZ, duracionDe, leerJson, norm, palabrasDe, textoVoz } from './lib/comun.mjs';
import { insertarHuecos, limpiarVoz } from './lib/voz-limpia.mjs';

const CIERRE = 2.5; // lo que dura el cierre
const TEXTOS = new Set(['texto', 'pregunta', 'opciones', 'fuente', 'rotulo', 'etiqueta', 'chip', 'nombre', 'antes', 'despues', 'archivo', 'color']);
const alCuadro = (x) => Math.round(x * FPS) / FPS;

const parecido = (a, b) => {
  if (a === b) return 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return 1 - prev[b.length] / Math.max(a.length, b.length, 1);
};
/** Alinea las palabras del guion con las de la voz. Las que no encuentra las reparte entre sus vecinas. */
function alinear(guion, voz) {
  const N = guion.length, M = voz.length, S = Array.from({ length: N + 1 }, () => new Float64Array(M + 1)), T = Array.from({ length: N + 1 }, () => new Uint8Array(M + 1));
  for (let i = 1; i <= N; i++) { S[i][0] = -i; T[i][0] = 1; }
  for (let j = 1; j <= M; j++) { S[0][j] = -j; T[0][j] = 2; }
  for (let i = 1; i <= N; i++) for (let j = 1; j <= M; j++) {
    const s = parecido(guion[i - 1], voz[j - 1].n), d = S[i - 1][j - 1] + (s >= 0.99 ? 2 : s >= 0.6 ? 1 : -1.5), a = S[i - 1][j] - 1, z = S[i][j - 1] - 1;
    if (d >= a && d >= z) { S[i][j] = d; T[i][j] = 0; } else if (a >= z) { S[i][j] = a; T[i][j] = 1; } else { S[i][j] = z; T[i][j] = 2; }
  }
  const par = new Array(N).fill(-1);
  for (let i = N, j = M; i > 0 || j > 0;) {
    if (i > 0 && j > 0 && T[i][j] === 0) { if (parecido(guion[i - 1], voz[j - 1].n) >= 0.6) par[i - 1] = j - 1; i--; j--; } else if (i > 0 && (j === 0 || T[i][j] === 1)) i--; else j--;
  }
  const t = par.map((k) => (k >= 0 ? { d: voz[k].d, h: voz[k].h } : null)), faltan = par.flatMap((k, i) => (k < 0 ? [i] : []));
  for (let a = 0; a < N; a++) {
    if (t[a]) continue;
    let b = a; while (b < N && !t[b]) b++;
    const ini = a > 0 ? t[a - 1].h : 0, fin = b < N ? Math.max(t[b].d, ini + 0.02) : ini + 0.3 * (b - a);
    for (let k = a; k < b; k++) t[k] = { d: ini + ((fin - ini) * (k - a)) / (b - a), h: ini + ((fin - ini) * (k - a + 1)) / (b - a) };
    a = b - 1;
  }
  return { tiempos: t, faltan };
}

// Formas que delatan el trato equivocado (no es exhaustivo: avisa, no corrige).
const entera = (lista) => new RegExp(`(?<!\\p{L})(?:${lista})(?!\\p{L})`, 'iu'); // \b no sirve: para JavaScript «á» no es una letra
const TRATO = {
  vos: entera('tienes|puedes|quieres|haces|sabes|debes|eres|tú|contigo|descárgalo|llévalo|pruébalo|mira esto'),
  tu: entera('vos|tenés|podés|querés|hacés|sabés|debés|sos|tocá|mirá|probá|descargalo|llevalo|probalo|empezá|usá|elegí'),
  usted: entera('vos|tenés|podés|querés|tocá|mirá|tienes|puedes|quieres|tú|contigo|descargalo|descárgalo'),
};

export function armar(R) {
  const { reel, libro, indice } = R, malos = [], avisos = [];
  if (!Array.isArray(reel.voz) || !reel.voz.length) throw new Error('reel.json no tiene "voz" (la lista de frases que se dicen)');
  if (!reel.escenas?.length) throw new Error('reel.json no tiene "escenas"');

  // ── la voz ──
  const archVoz = path.join(R.voz, 'voz.json');
  if (!fs.existsSync(archVoz)) throw new Error(`todavía no hay voz real para «${R.id}». Para probar gratis: ./kit probar ${R.id}  ·  para pedirla: ./kit voz ${R.id}`);
  const v = leerJson(archVoz);
  if (v.texto !== textoVoz(reel.voz)) throw new Error(`el guion cambió después de pedir la voz. Volvé a pedirla (./kit voz ${R.id}) o dejá el guion como estaba`);
  fs.mkdirSync(R.trabajo, { recursive: true });
  const wav = path.join(R.trabajo, 'voz.wav'), limpia = limpiarVoz({ origen: path.join(R.voz, 'voz.mp3'), palabras: v.palabras, salida: wav });
  const pals = reel.voz.flatMap((f, i) => palabrasDe(f, i)), flat = pals.map((p) => p.n);
  const { tiempos, faltan } = alinear(flat, limpia.palabras.map((w) => ({ n: norm(w.texto), d: w.desde, h: w.hasta })).filter((w) => w.n));
  if (faltan.length) avisos.push(`la voz no dice (o dice distinto): ${faltan.map((i) => pals[i].t).join(', ')}`);
  const buscar = (frase, desde) => {
    const [texto, n] = frase.split('#'), q = texto.trim().split(/\s+/).map(norm).filter(Boolean);
    let k = -1;
    for (let vez = 0, i = desde; vez < Number(n ?? 1); vez++, i = k + q.length) { k = -1; for (; i <= flat.length - q.length; i++) if (q.every((w, j) => flat[i + j] === w)) { k = i; break; } if (k < 0) return null; }
    return { i: k, fin: k + q.length - 1 };
  };
  const huecos = insertarHuecos(wav, (reel.huecos ?? []).map((h) => { const b = buscar(h.despues, 0); if (!b) throw new Error(`el hueco «${h.nombre}»: «${h.despues}» no se dice en la voz`); return { nombre: h.nombre, t: tiempos[b.fin].h, dura: h.dura }; }));
  const golpes = huecos.lista.flatMap((h) => Array.from({ length: Math.ceil(h.hasta - h.desde) }, (_, k) => h.desde + k)); // la cuenta del quiz cambia cada segundo
  for (const w of tiempos) { w.d = huecos.mapa(w.d); w.h = huecos.mapa(w.h); }
  const palabras = pals.map((p, i) => ({ p: p.p, t: p.t, f: p.f, clave: p.clave, d: +tiempos[i].d.toFixed(3), h: +tiempos[i].h.toFixed(3) })), finVoz = palabras.at(-1).h;

  // ── "@palabra" → segundos del video ──
  const momento = (s, desde, donde) => {
    const m = /^@(.+?)([+-]\d+(?:\.\d+)?)?$/.exec(s.trim()), mas = Number(m[2] ?? 0);
    if (m[1].startsWith('hueco.')) { const h = huecos.lista.find((x) => `hueco.${x.nombre}` === m[1]); if (!h) throw new Error(`${donde}: no hay un hueco «${m[1].slice(6)}»`); return h.desde + mas; }
    const b = buscar(m[1], desde);
    if (!b) throw new Error(`${donde}: «${m[1]}» no se dice${desde ? ` desde «${pals[desde].t}» en adelante` : ''}. Tiene que ser una palabra (o varias seguidas) de "voz", tal cual`);
    return palabras[b.i].d + mas;
  };

  // ── el cierre y las escenas ──
  const iUlt = palabras.findIndex((w) => w.f === reel.voz.length - 1);
  const desdeCierre = alCuadro(Math.max((reel.cierre?.desde ? momento(reel.cierre.desde, 0, 'cierre') : palabras[iUlt].d) - 0.06, finVoz + 0.4 - CIERRE)), duracion = alCuadro(Math.max(desdeCierre + CIERRE, finVoz + 0.4));
  let cursor = 0;
  const inicios = reel.escenas.map((e, i) => {
    if (i === 0) return { t: 0, i: 0 };
    if (!e.desde) throw new Error(`la escena ${i + 1} no tiene "desde" (la palabra en la que entra)`);
    const t = momento(e.desde, cursor, `escena ${i + 1}`), b = buscar(e.desde.replace(/^@/, '').replace(/[+-]\d+(\.\d+)?$/, ''), cursor);
    if (b) cursor = b.i;
    return { t: alCuadro(Math.max(0.3, t - 0.06)), i: cursor };
  });
  inicios.forEach((x, i) => { const sig = inicios[i + 1]?.t ?? desdeCierre; if (sig < x.t + 0.4) throw new Error(`la escena ${i + 1} dura ${(sig - x.t).toFixed(2)} s: es muy poco (entra a ${x.t.toFixed(2)} y la que sigue a ${sig.toFixed(2)})`); });

  // ── textos del libro: "resalta": [{ "texto": "…" }], "camara": [{ "texto": "…", "z": 1.3 }], "recorte": "…" ──
  const usadas = new Map();
  const pagina = (n) => { const p = indice.paginas[String(n)]; if (!p) throw new Error(`el libro no tiene página ${n} (tiene ${indice.total})`); usadas.set(`p${String(n).padStart(3, '0')}.jpg`, { w: p.w, h: p.h }); return p; };
  const enLibro = (n, texto) => {
    const p = pagina(n), q = texto.split(/\s+/).map(norm).filter(Boolean), w = p.palabras.map((x) => ({ n: norm(x[0]), r: x.slice(1) })).filter((x) => x.n);
    const i = w.findIndex((_, k) => q.every((s, j) => w[k + j]?.n === s));
    if (i < 0) throw new Error(`«${texto}» no está en la página ${n} del libro. Copialo tal cual está en paginas/texto.txt (o buscalo: ./kit buscar "…")`);
    const renglones = [];
    for (const { r } of w.slice(i, i + q.length)) { const u = renglones.at(-1); if (u && r[1] < u[3] && r[3] > u[1] && r[0] >= u[0]) { u[2] = Math.max(u[2], r[2]); u[1] = Math.min(u[1], r[1]); u[3] = Math.max(u[3], r[3]); } else renglones.push([...r]); }
    return renglones;
  };
  const caja = (rs) => [Math.min(...rs.map((r) => r[0])), Math.min(...rs.map((r) => r[1])), Math.max(...rs.map((r) => r[2])), Math.max(...rs.map((r) => r[3]))];
  const delLibro = (x) => {
    if (typeof x.img === 'number') pagina(x.img);
    (x.paginas ?? []).forEach(pagina);
    const img = x.img ?? x.camara?.[0]?.img;
    if (x.resalta) x.resalta = x.resalta.flatMap((r) => (r.texto ? enLibro(r.img ?? img, r.texto).map((z, k) => ({ ...r, texto: undefined, r: z, m: typeof r.m === 'number' ? r.m + 0.12 * k : r.m })) : [r]));
    if (x.camara && x.k !== 'dibujo') x.camara = x.camara.map((c) => {
      if (typeof c.img === 'number') pagina(c.img);
      if (!c.texto) return c;
      const [x0, y0, x1, y1] = caja(enLibro(c.img ?? img, c.texto)), z = c.z ?? 1.25, ancho = x.ancho ?? (x.k === 'ventana' ? 940 : 1000), visto = (x.k === 'ventana' ? (x.caja?.[2] ?? 940) : 1080) / (2 * ancho * z);
      return { ...c, texto: undefined, z, x: visto >= 0.5 ? 0.5 : Math.min(1 - visto, Math.max(visto, (x0 + x1) / 2)), y: (y0 + y1) / 2 }; // sin dejar aire a los costados de la página
    });
    if (typeof x.recorte === 'string') { const [x0, y0, x1, y1] = caja(enLibro(x.img, x.recorte)); x.recorte = [Math.max(0, x0 - 0.04), Math.max(0, y0 - 0.025), Math.min(1, x1 + 0.04), Math.min(1, y1 + 0.025)]; }
    return x;
  };

  // ── fotos y clips ──
  const medios = new Map();
  const medio = (f, desde, hasta, n) => {
    const a = [path.join(RAIZ, f.archivo ?? ''), path.join(R.dir, f.archivo ?? '')].find((x) => f.archivo && fs.existsSync(x));
    if (!a) throw new Error(`escena ${n}: no está el archivo «${f.archivo}»`);
    const nombre = `${medios.size}-${path.basename(a)}`;
    medios.set(nombre, a);
    const ia = f.ia ?? path.relative(path.join(RAIZ, 'ia'), a).split(path.sep)[0] !== '..';
    const sal = { ...f, archivo: nombre, ia };
    if (f.k === 'clip') {
      if (typeof f.sincro === 'number') { sal.desde = desde - f.sincro; sal.vel = 1; if (sal.desde < -0.02) throw new Error(`escena ${n}: el clip que habla arranca en el segundo ${f.sincro} de la voz y la escena entra antes (${desde.toFixed(2)})`); sal.desde = Math.max(0, sal.desde); }
      const dura = duracionDe(a), usa = (sal.desde ?? 0) + (hasta - desde) * (sal.vel ?? 1);
      if (usa > dura + 0.05) malos.push(`escena ${n}: necesita ${usa.toFixed(1)} s del clip ${path.basename(a)} y dura ${dura.toFixed(1)} s (cortá la escena antes o bajá "vel")`);
    }
    return sal;
  };

  const escenas = reel.escenas.map((e, i) => {
    const desde = inicios[i].t, hasta = inicios[i + 1]?.t ?? desdeCierre, donde = `escena ${i + 1}`;
    if (!e.fondo?.k) throw new Error(`${donde}: falta "fondo": { "k": "…" }`);
    const resolver = (x, clave) => {
      if (typeof x === 'string') { if (!x.startsWith('@') || TEXTOS.has(clave)) return x; const t = +(momento(x, inicios[i].i, donde) - desde).toFixed(3); golpes.push(desde + t); return t; }
      if (Array.isArray(x)) return x.map((y) => resolver(y, clave));
      if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, resolver(y, k)]));
      return x;
    };
    let fondo = delLibro(resolver(e.fondo));
    if (fondo.k === 'clip' || fondo.k === 'foto') fondo = medio(fondo, desde, hasta, i + 1);
    golpes.push(desde);
    return { tipo: 'escena', desde, hasta, fondo, capas: resolver(e.capas ?? []).map(delLibro), subtitulos: e.subtitulos, ia: fondo.ia === true };
  });
  escenas.push({ tipo: 'cierre', desde: desdeCierre, hasta: duracion });
  golpes.push(desdeCierre, desdeCierre + 1.25);
  const fx = (reel.fx ?? []).map((f) => { const t = momento(f.en, 0, `efecto ${f.tipo}`); golpes.push(t); return { tipo: f.tipo, fuerza: f.fuerza, t }; });
  const titular = reel.titular ? { ...reel.titular, hasta: momento(reel.titular.hasta, 0, 'titular') } : null;
  if (titular) golpes.push(titular.hasta);
  const tapa = libro.tapa ?? 1;
  pagina(tapa);

  // ── controles que no necesitan render ──
  const sacarTextos = (x, k) => (typeof x === 'string' ? (TEXTOS.has(k) && !['archivo', 'color', 'nombre'].includes(k) ? [x] : []) : Array.isArray(x) ? x.flatMap((y) => sacarTextos(y, k)) : x && typeof x === 'object' ? Object.entries(x).flatMap(([q, y]) => (['resalta', 'camara'].includes(q) ? [] : sacarTextos(y, q))) : []);
  const pantalla = [...sacarTextos(reel.titular ?? {}), ...reel.escenas.flatMap((e) => sacarTextos(e.capas ?? [])), ...reel.escenas.flatMap((e) => sacarTextos(e.fondo.elementos ?? [])), libro.nombre, libro.bajada, libro.boton, libro.leyenda].filter(Boolean);
  const todo = [...reel.voz, ...pantalla].map((s) => s.replace(/\*/g, '').replace(/\n/g, ' ')), junto = ` ${todo.flatMap((s) => [...s.split(/\s+/).map(norm).filter(Boolean), '|']).join(' ')} `;
  for (const p of libro.palabras_prohibidas ?? []) if (junto.includes(` ${p.split(/\s+/).map(norm).filter(Boolean).join(' ')} `)) malos.push(`dice «${p}», que está en "palabras_prohibidas"`);
  const trato = norm(libro.trato ?? ''), mal = TRATO[trato] && todo.map((s) => TRATO[trato].exec(s)?.[0]).filter(Boolean);
  if (mal?.length) avisos.push(`el trato es «${libro.trato}» y aparece: ${[...new Set(mal)].join(', ')}`);
  if (/\d/.test(textoVoz(reel.voz))) malos.push('la voz tiene cifras: escribí los números en letras («treinta», no «30»), si no la voz y el subtítulo se desfasan');
  const e0 = reel.escenas[0];
  if (!reel.titular && !(e0.capas ?? []).some((c) => (c.texto || c.k === 'karaoke' || c.k === 'quiz') && c.m === undefined)) avisos.push('el primer cuadro no tiene texto: el gancho tiene que leerse desde el cuadro 0 (una capa sin "m" en la primera escena)');
  if (palabras.findIndex((w) => w.f === 1) > 0 && palabras.find((w) => w.f === 1).d > 3.6) avisos.push(`la primera frase (el gancho) termina a los ${palabras.find((w) => w.f === 1).d.toFixed(1)} s: conviene que entre en los primeros 3`);
  const orden = [...new Set(golpes.filter((t) => t >= 0 && t <= duracion).map((t) => +t.toFixed(2)))].sort((a, b) => a - b);
  for (let i = 0; i < orden.length; i++) { const sig = orden[i + 1] ?? duracion; if (sig - orden[i] > 3) avisos.push(`entre ${orden[i].toFixed(1)} y ${sig.toFixed(1)} s no cambia nada (${(sig - orden[i]).toFixed(1)} s): sumá un corte, una capa o un efecto`); }
  const [dMin, dMax] = reel.duracion ?? [12, 45];
  if (duracion < dMin || duracion > dMax) avisos.push(`dura ${duracion.toFixed(1)} s (lo pedido es entre ${dMin} y ${dMax})`);

  const marca = { nombre: libro.nombre, bajada: libro.bajada, boton: reel.boton ?? libro.boton, leyenda: libro.leyenda, etiqueta_ia: libro.etiqueta_ia || 'Imagen creada con IA', tapa, total_paginas: indice.total, color: libro.color, color_fondo: libro.color_fondo, color_boton: libro.color_boton };
  return {
    props: { duracion, palabras, escenas, fx, titular, marca, imagenes: Object.fromEntries(usadas) },
    voz: wav, medios, malos, avisos, duracion, simulada: !!v.simulada, usaIA: escenas.some((e) => e.ia),
    resumen: `${R.id}: ${duracion.toFixed(1)} s · ${escenas.length} escenas · ${palabras.length} palabras · ${v.simulada ? 'VOZ SIMULADA (gratis)' : `voz ${v.voz ?? ''}`} · pausas recortadas: ${limpia.recortadas} (${limpia.quitado.toFixed(1)} s)`,
  };
}
