// FONDOS de una escena: marca · color · pagina · ventana · clip · foto · dibujo (este último en formatos/Dibujo2D.tsx).
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useVideoConfig } from 'remotion';
import { COL, col, conAlfa, lerp, mod, salida } from './tema';
import { Pagina, altoDe, num } from './comun';

export const Rayos: React.FC<{ t: number; color: string; fuerza?: number }> = ({ t, color, fuerza = 0.15 }) => (
  <AbsoluteFill style={{ background: color }}>
    <AbsoluteFill style={{ background: `repeating-conic-gradient(from ${t * 9}deg at 50% 46%, rgba(255,255,255,${fuerza}) 0deg 7deg, rgba(255,255,255,0) 7deg 14deg)` }} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 46%, rgba(255,255,255,0.10), rgba(0,0,0,0.28) 100%)' }} />
  </AbsoluteFill>
);

/** El fondo de la marca: color oscuro, dos luces que se mueven y una trama de puntos del color de acento que sube despacio. Siempre se mueve. */
export const FondoMarca: React.FC<{ t: number; color?: string }> = ({ t, color }) => {
  const x1 = 22 + 9 * Math.sin(t * 0.7), y1 = 14 + 6 * Math.cos(t * 0.5), x2 = 84 + 7 * Math.cos(t * 0.6), y2 = 86 + 6 * Math.sin(t * 0.45);
  return (
    <AbsoluteFill style={{ background: col(color, COL.fondo) }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${x1}% ${y1}%, rgba(255,255,255,0.14) 0, transparent 52%), radial-gradient(circle at ${x2}% ${y2}%, rgba(0,0,0,0.45) 0, transparent 52%)` }} />
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${conAlfa(COL.acento, 0.2)} 5px, transparent 6px)`, backgroundSize: '72px 72px', backgroundPosition: `${mod(t * 18, 72)}px ${-mod(t * 46, 72)}px` }} />
    </AbsoluteFill>
  );
};

// La cámara: pasos [{ m, img?, x, y, z, yFoco }]. En cada paso SALTA (0,22 s) a ese punto de la página; si cambia `img`, es un corte a otra página.
const enfocar = (f: any, t: number) => {
  const pasos: any[] = (f.camara?.length ? f.camara : [{}]).map((c: any, i: number) => ({ img: c.img ?? f.img, x: num(c.x, 0.5), y: num(c.y, 0.5), z: num(c.z, 1), yFoco: num(c.yFoco, num(f.yFoco, 800)), t: i === 0 ? 0 : num(c.m, i * 1.2) }));
  let i = 0;
  while (i + 1 < pasos.length && t >= pasos[i + 1].t) i++;
  const b = pasos[i], corte = i === 0 || pasos[i - 1].img !== b.img, a = corte ? b : pasos[i - 1];
  const p = corte ? 1 : salida((t - b.t) / 0.22);
  return { img: b.img, desde: b.t, entra: corte ? salida((t - b.t) / 0.28) : 1, z: lerp(a.z, b.z, p) * (1 + 0.015 * (t - b.t)), x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), yFoco: lerp(a.yFoco, b.yFoco, p) };
};
const resaltesDe = (lista: any[] | undefined, img: any, t: number) => (lista ?? []).filter((r) => (r.img ?? img) === img).map((r) => ({ r: r.r, estilo: r.estilo, color: r.color, q: t >= num(r.m2, 1e9) ? 0 : salida((t - num(r.m, 0.3)) / 0.3) }));

/** La página real a pantalla completa, con cámara. `desvanece: [y0, y1]` la funde con el fondo hacia abajo (para apoyar subtítulos o una tarjeta). */
const PaginaFondo: React.FC<{ f: any; t: number }> = ({ f, t }) => {
  const c = enfocar(f, t), ancho = f.ancho ?? 1000, alto = altoDe(c.img, ancho);
  const [a, b] = f.desvanece ?? [1180, 1270], [c0, c1] = f.arriba ?? [0, 0];
  const mascara = `linear-gradient(to bottom, ${c1 > 0 ? `transparent ${c0}px, #000 ${c1}px` : '#000 0px'}, #000 ${a}px, transparent ${b}px)`;
  return (
    <AbsoluteFill>
      <FondoMarca t={t} />
      <AbsoluteFill style={{ WebkitMaskImage: mascara, maskImage: mascara }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: ancho, height: alto, transformOrigin: '0 0', transform: `translate(${540 - c.x * ancho * c.z}px, ${c.yFoco - c.y * alto * c.z + (1 - c.entra) * 90}px) scale(${c.z})` }}>
          <Pagina img={c.img} ancho={ancho} resaltes={resaltesDe(f.resalta, c.img, t)} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** La página adentro de una ventana con borde: lo que queda afuera de la ventana no se ve. caja = [x, y, ancho, alto]. */
const Ventana: React.FC<{ f: any; t: number }> = ({ f, t }) => {
  const [X, Y, W, H] = f.caja ?? [70, 700, 940, 540];
  const c = enfocar(f, t), ancho = f.ancho ?? 940, alto = altoDe(c.img, ancho), entra = num(f.entra, 0), sube = salida((t - entra) / 0.32);
  return (
    <AbsoluteFill>
      <FondoMarca t={t} />
      {t >= entra && (
        <div style={{ position: 'absolute', left: X, top: Y + (1 - sube) * 760, width: W, height: H, borderRadius: 22, overflow: 'hidden', background: COL.crema, border: `6px solid ${COL.tinta}`, boxShadow: '0 18px 0 rgba(0,0,0,0.35)', boxSizing: 'border-box' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: ancho, height: alto, transformOrigin: '0 0', transform: `translate(${W / 2 - c.x * ancho * c.z}px, ${H / 2 - c.y * alto * c.z}px) scale(${c.z})` }}>
            <Pagina img={c.img} ancho={ancho} resaltes={resaltesDe(f.resalta, c.img, t)} sombra={false} />
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/** Un video a pantalla completa, sin su audio. desde = segundo del clip con el que arranca la escena · vel · zoom [inicio, fin] · espejo. */
const Clip: React.FC<{ f: any; t: number; dur: number; desde: number }> = ({ f, t, dur, desde }) => {
  const { fps } = useVideoConfig();
  const [z0, z1] = f.zoom ?? [1, 1.05], z = lerp(z0, z1, dur > 0 ? Math.min(1, t / dur) : 0);
  const estilo = { width: 1080, height: 1920, objectFit: 'cover' as const };
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${f.espejo ? -z : z}, ${z})`, transformOrigin: `50% ${f.origenY ?? 42}%` }}>
        {f.k === 'foto' ? <Img src={staticFile(`medios/${f.archivo}`)} style={estilo} /> : (
          <Sequence from={Math.round(desde * fps)} layout="none"><OffthreadVideo src={staticFile(`medios/${f.archivo}`)} trimBefore={Math.round((f.desde ?? 0) * fps)} playbackRate={f.vel ?? 1} muted style={estilo} /></Sequence>
        )}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `linear-gradient(to bottom, rgba(0,0,0,${f.velo ?? 0.18}), transparent 30%, transparent 58%, rgba(0,0,0,${(f.velo ?? 0.18) + 0.2}))` }} />
    </AbsoluteFill>
  );
};

export const FONDOS: Record<string, React.FC<any>> = {
  marca: ({ f, t }) => <FondoMarca t={t} color={f.color} />,
  color: ({ f, t }) => <Rayos t={t} color={col(f.color, COL.acento)} />,
  pagina: PaginaFondo, ventana: Ventana, clip: Clip, foto: Clip,
};
