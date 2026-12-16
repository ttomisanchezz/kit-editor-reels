// El reel: escenas (un fondo + capas) que cambian con la voz, subtítulo de a una palabra, efectos globales, pie legal y etiqueta de IA. Sin audio: lo mezcla ffmpeg después.
import React, { useEffect } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { COL, aplicarMarca, rebote } from './tema';
import { CSS_FUENTES, F, ZONA, ponerImagenes, useFuentes } from './comun';
import { FONDOS } from './Fondos';
import { CAPAS } from './Capas';
import { Cierre } from './Cierre';
import { Titular } from './formatos/Titular';
import { Numero, Portada, Resumen } from './formatos/Lista3';
import { Cartel, Gris } from './formatos/AntesDespues';
import { Dibujo, Karaoke, Recorte } from './formatos/Dibujo2D';
import { Quiz } from './formatos/Quiz';

const TODOS_FONDOS: Record<string, React.FC<any>> = { ...FONDOS, dibujo: Dibujo };
const TODAS_CAPAS: Record<string, React.FC<any>> = { ...CAPAS, numero: Numero, portada: Portada, resumen: Resumen, gris: Gris, cartel: Cartel, karaoke: Karaoke, recorte: Recorte, quiz: Quiz };
const buscar = (que: string, mapa: any, k: string) => { if (!mapa[k]) throw new Error(`${que} desconocido: «${k}» (hay: ${Object.keys(mapa).join(', ')})`); return mapa[k]; };

const Subtitulo: React.FC<{ w: any; t: number }> = ({ w, t }) => (
  <div style={{ position: 'absolute', left: 0, width: 1080, top: ZONA.subtitulo, transform: 'translateY(-50%)', textAlign: 'center' }}>
    <span data-critico="subtitulo" style={{ display: 'inline-block', transform: `scale(${0.84 + 0.16 * rebote((t - w.d + 0.04) / 0.11)})`, padding: '8px 34px 12px', borderRadius: 24, background: '#14181D', fontFamily: F.texto, fontWeight: 700, fontSize: w.t.length > 13 ? 66 : w.t.length > 10 ? 78 : 92, lineHeight: 1.15, color: w.clave ? COL.acento : '#fff', boxShadow: '0 8px 28px rgba(0,0,0,0.45)', border: `4px solid ${w.clave ? COL.acento : 'rgba(255,255,255,0.22)'}`, whiteSpace: 'nowrap' }}>{w.t}</span>
  </div>
);
// Una pausa corta deja la palabra en pantalla hasta la siguiente; una larga (o el final) la saca.
const finDe = (p: any[], i: number) => (p[i + 1] && p[i + 1].d - p[i].h <= 0.6 ? Math.max(p[i + 1].d - 0.04, p[i].d + 0.15) : p[i].h + 0.35);

const efectos = (fx: any[], t: number) => {
  let dx = 0, dy = 0, zoom = 0, luz = 0;
  for (const f of fx) {
    const d = t - f.t;
    if (d < 0) continue;
    if (f.tipo === 'sacudida' && d < 0.5) { const p = d / 0.5, a = (f.fuerza ?? 22) * (1 - p) ** 2; dx += a * Math.sin(p * 46); dy += a * 0.7 * Math.cos(p * 38); }
    if (f.tipo === 'zoom' && d < 0.3) zoom += (f.fuerza ?? 0.12) * (1 - d / 0.3) ** 2;
    if (f.tipo === 'destello' && d < 0.3) luz = Math.max(luz, d < 0.1 ? 0.9 : 0.9 * (1 - (d - 0.1) / 0.2) ** 2);
  }
  return { dx, dy, zoom, luz };
};

// El control de zona segura: en cada cuadro mide dónde quedó cada elemento con data-critico y lo manda por consola; render.mjs lo junta en zona.json.
// Se mide contra el propio lienzo (#lienzo): mientras carga, Remotion lo tiene corrido fuera de la pantalla.
const avisar = new Function('x', 'console.log(x)'); // así no sale en pantalla: Remotion imprime todo console.log que venga del código del video, y serían cientos de renglones
const medir = (frame: number) => {
  const sal: any[] = [], lienzo = document.getElementById('lienzo')!.getBoundingClientRect(), e = 1080 / lienzo.width, enX = (x: number) => Math.round((x - lienzo.left) * e), enY = (y: number) => Math.round((y - lienzo.top) * e);
  document.querySelectorAll('[data-critico]').forEach((el) => {
    let op = 1;
    for (let x: Element | null = el; x; x = x.parentElement) op *= Number(getComputedStyle(x).opacity);
    if (op < 0.4) return;
    const r = el.getBoundingClientRect();
    sal.push([el.getAttribute('data-critico')!.replace(/[*\n]/g, ' ').slice(0, 60), enX(r.left), enY(r.top), enX(r.right), enY(r.bottom)]);
  });
  avisar(`ZONA ${JSON.stringify({ f: frame, e: sal })}`);
};

export const Reel: React.FC<any> = ({ palabras, escenas, fx, marca, imagenes, titular, controlar }) => {
  aplicarMarca(marca);
  ponerImagenes(imagenes);
  useFuentes();
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), t = frame / fps;
  useEffect(() => { if (controlar) medir(frame); }, [frame]);
  if (!escenas.length) return null;
  const ultima = escenas[escenas.length - 1];
  const e = escenas.find((x: any) => t >= x.desde && t < x.hasta) ?? ultima, tl = t - e.desde, dur = e.hasta - e.desde, cierre = e.tipo === 'cierre';
  const i = palabras.findIndex((w: any, k: number) => t >= w.d - 0.04 && t < finDe(palabras, k)), s = efectos(fx, t);
  const Fondo = cierre ? null : buscar('Fondo', TODOS_FONDOS, e.fondo.k);
  const pie = [e.ia ? marca.etiqueta_ia : null, marca.leyenda].filter(Boolean).join(' · ');
  return (
    <AbsoluteFill id="lienzo" style={{ width: 1080, height: 1920, background: COL.fondo, overflow: 'hidden' }}>
      <style>{CSS_FUENTES}</style>
      <AbsoluteFill style={{ transform: `translate(${s.dx}px, ${s.dy}px) scale(${1 + (Math.abs(s.dx) + Math.abs(s.dy)) * 0.0012 + s.zoom})` }}>
        {cierre ? <Cierre t={tl} marca={marca} /> : (
          <>
            {Fondo && <Fondo f={e.fondo} t={tl} dur={dur} desde={e.desde} />}
            {e.capas.map((c: any, k: number) => { const C = buscar('Capa', TODAS_CAPAS, c.k); return <C key={k} c={c} t={tl} dur={dur} desde={e.desde} marca={marca} palabras={palabras} />; })}
          </>
        )}
        {titular && !cierre && <Titular c={titular} t={t} fin={ultima.desde} />}
      </AbsoluteFill>
      {s.luz > 0 && <AbsoluteFill style={{ background: '#fff', opacity: s.luz }} />}
      {!cierre && e.subtitulos !== false && i >= 0 && <Subtitulo w={palabras[i]} t={t} />}
      {pie && <div style={{ position: 'absolute', left: 0, width: 1080, top: ZONA.pie, textAlign: 'center' }}><span data-critico={pie} style={{ display: 'inline-block', padding: '4px 16px 6px', borderRadius: 10, background: 'rgba(20,24,29,0.82)', fontFamily: F.texto, fontWeight: 700, fontSize: Math.min(28, Math.floor(900 / (pie.length * 0.54))), lineHeight: 1.2, color: COL.crema, whiteSpace: 'nowrap' }}>{pie}</span></div>}
    </AbsoluteFill>
  );
};
