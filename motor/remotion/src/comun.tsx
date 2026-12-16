// Piezas comunes: fuentes, zona segura, textos con *palabra clave* y las páginas reales del libro.
import React, { useEffect, useState } from 'react';
import { Img, continueRender, delayRender, staticFile } from 'remotion';
import { COL, clamp, col, conAlfa, sobre } from './tema';

// ── zona segura: nada importante arriba de 230 ni abajo de 1500 (lo tapa la interfaz). El 4:5 es el recorte de 190 a 1540. ──
export const ZONA = { arriba: 230, abajo: 1500, subtitulo: 1344, pie: 1442 };

// ── fuentes (todas OFL, en motor/fuentes) ──
export const F = { titular: '"Titular", Georgia, serif', mano: '"Mano", cursive', texto: '"Texto", Arial, sans-serif' };
export const CSS_FUENTES = `
@font-face{font-family:"Titular";font-weight:700;src:url(${staticFile('fuentes/ZillaSlab-Bold.ttf')}) format("truetype");}
@font-face{font-family:"Mano";font-weight:400 700;src:url(${staticFile('fuentes/Caveat.ttf')}) format("truetype");}
@font-face{font-family:"Texto";font-weight:400;src:url(${staticFile('fuentes/AtkinsonHyperlegible-Regular.ttf')}) format("truetype");}
@font-face{font-family:"Texto";font-weight:700;src:url(${staticFile('fuentes/AtkinsonHyperlegible-Bold.ttf')}) format("truetype");}
*{font-variant-numeric:lining-nums;}`;
export const useFuentes = () => {
  const [espera] = useState(() => delayRender('Cargando las fuentes'));
  useEffect(() => {
    Promise.all(['700 40px "Titular"', '700 40px "Mano"', '400 40px "Texto"', '700 40px "Texto"'].map((c) => document.fonts.load(c, 'AaÁñ0¿?¡!'))).then(() => continueRender(espera), () => continueRender(espera));
  }, [espera]);
};

// ── tiempos: el planificador ya pasó todo a segundos desde que empieza la escena ──
export const num = (x: any, def: number) => (typeof x === 'number' ? x : def);
export const vivo = (c: any, t: number, dur: number) => t >= num(c.m, 0) && t < num(c.m2, dur + 1);

// ── texto con *clave* ──
export type Parte = { w: string; clave: number }; // clave = número de la *clave* (0, 1…) o -1
export type Palabra = Parte[];
export const partir = (texto: string, max: number): Palabra[][] => {
  const lineas: Palabra[][] = [];
  let n = -1;
  texto.split('\n').forEach((parrafo) => {
    const pals: Palabra[] = [];
    let abierta = false;
    parrafo.split('*').forEach((seg, i) => {
      const esClave = i % 2 === 1;
      if (esClave) n++;
      seg.split(/(\s+)/).forEach((trozo) => {
        if (!trozo) return;
        if (/^\s+$/.test(trozo)) { abierta = false; return; }
        const parte = { w: trozo, clave: esClave ? n : -1 };
        if (abierta) pals[pals.length - 1].push(parte); else { pals.push([parte]); abierta = true; }
      });
    });
    let ln: Palabra[] = [], largo = 0;
    for (const p of pals) {
      const l = p.reduce((a, x) => a + x.w.length, 0);
      if (ln.length && largo + 1 + l > max) { lineas.push(ln); ln = []; largo = 0; }
      largo += (ln.length ? 1 : 0) + l;
      ln.push(p);
    }
    if (ln.length) lineas.push(ln);
  });
  return lineas;
};
const LETRA = 0.66; // ancho de una mayúscula de Zilla Slab Bold, en em
const largoDe = (ln: Palabra[]) => ln.reduce((a, p) => a + p.reduce((b, x) => b + x.w.length, 0), 0) + ln.length - 1;
/** La letra más grande con la que el texto entra en ancho × alto. Si trae \n, respeta esos renglones. */
export const ajustar = (texto: string, ancho: number, alto: number, mayor = 130, menor = 40) => {
  const parrafos = texto.split('\n').length;
  for (let tam = mayor; tam > menor; tam -= 4) {
    const ln = partir(texto, Math.floor(ancho / (tam * LETRA)));
    if (ln.length * tam * 1.1 <= alto && ln.every((l) => largoDe(l) * tam * LETRA <= ancho) && (parrafos === 1 || ln.length === parrafos)) return { tam, ln };
  }
  return { tam: menor, ln: partir(texto, Math.floor(ancho / (menor * LETRA))) };
};
/** Renglones en mayúsculas con las claves sobre marcador. q(n) = cuánto está pintado el marcador de la clave n (0-1). */
export const Renglones: React.FC<{ ln: Palabra[][]; tam: number; q?: (n: number) => number; color?: string; marcador?: string; centrado?: boolean; sombra?: boolean }> = ({ ln, tam, q = () => 1, color = '#FFFFFF', marcador = COL.acento, centrado = true, sombra = true }) => (
  <div style={{ fontFamily: F.titular, fontWeight: 700, fontSize: tam, lineHeight: 1.1, textTransform: 'uppercase', color, letterSpacing: -1, textAlign: centrado ? 'center' : 'left', textShadow: sombra ? `0 ${tam * 0.05}px 0 rgba(0,0,0,0.35)` : 'none' }}>
    {ln.map((l, i) => (
      <div key={i} style={{ whiteSpace: 'nowrap' }}>
        {l.map((pal, j) => (
          <React.Fragment key={j}>
            {j > 0 && ' '}
            <span>
              {pal.map((p, k) => p.clave < 0 ? <span key={k}>{p.w}</span> : (
                <span key={k} style={{ display: 'inline-block', padding: `0 ${tam * 0.09}px`, margin: '0 -2px', borderRadius: tam * 0.1, color: q(p.clave) > 0.55 ? sobre(marcador) : color, backgroundImage: `linear-gradient(${marcador}, ${marcador})`, backgroundRepeat: 'no-repeat', backgroundSize: `${q(p.clave) * 100}% 100%`, transform: 'skewX(-5deg)', textShadow: 'none' }}>{p.w}</span>
              ))}
            </span>
          </React.Fragment>
        ))}
      </div>
    ))}
  </div>
);

// ── páginas reales del libro ──
let IMAGENES: Record<string, { w: number; h: number }> = {};
export const ponerImagenes = (x: any) => { IMAGENES = x ?? {}; };
export const nombrePagina = (p: string | number) => (typeof p === 'number' ? `p${String(p).padStart(3, '0')}.jpg` : p);
export const tamDe = (p: string | number): [number, number] => {
  const x = IMAGENES[nombrePagina(p)];
  if (!x) throw new Error(`No está la imagen ${nombrePagina(p)}`);
  return [x.w, x.h];
};
export const altoDe = (p: string | number, ancho: number) => { const [w, h] = tamDe(p); return (ancho * h) / w; };
/** La página tal cual es, con zonas resaltadas. r = [x0, y0, x1, y1] en fracciones de la página; q = cuánto está dibujado (0-1). */
export const Pagina: React.FC<{ img: string | number; ancho: number; resaltes?: { r: number[]; q: number; estilo?: string; color?: string }[]; sombra?: boolean }> = ({ img, ancho, resaltes = [], sombra = true }) => {
  const alto = altoDe(img, ancho);
  return (
    <div style={{ position: 'relative', width: ancho, height: alto, overflow: 'hidden', borderRadius: 10, boxShadow: sombra ? '0 24px 60px rgba(0,0,0,0.5), 0 6px 0 rgba(0,0,0,0.22)' : 'none' }}>
      <Img src={staticFile(`img/${nombrePagina(img)}`)} style={{ width: ancho, height: alto, display: 'block' }} />
      {resaltes.map((z, i) => {
        if (z.q <= 0) return null;
        const [x0, y0, x1, y1] = z.r, c = col(z.color, COL.acento);
        return <div key={i} style={{ position: 'absolute', left: x0 * ancho - 8, top: y0 * alto - 6, width: ((x1 - x0) * ancho + 16) * clamp(z.q), height: (y1 - y0) * alto + 12, borderRadius: 8, boxSizing: 'border-box', border: `${Math.max(4, ancho / 180)}px solid ${c}`, background: z.estilo === 'marco' ? 'transparent' : conAlfa(c, 0.3) }} />;
      })}
    </div>
  );
};
