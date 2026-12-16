// FORMATO ANIMACIÓN 2D: una explicación con dibujo de líneas que se trazan solas, al ritmo de la voz. Arriba, la frase con la palabra que suena marcada (karaoke).
//   fondo dibujo  { elementos: [...], camara: [{ m, x, y, z }], atenuar: [{ m, op }] }   lienzo de 940 × 690: (0, 0) es su esquina de arriba a la izquierda
//   capa  karaoke { y }                        la frase que se está diciendo (sale sola de la voz)
//   capa  recorte { img, recorte: [x0, y0, x1, y1], m, y, ancho, resalta }   un pedazo de la página real
// ELEMENTOS (m = cuándo empieza, dura = cuánto tarda en trazarse, fin = cuándo se borra, color: claro | acento | tenue | celeste | verde | rojo, ancho = grosor):
//   linea { pts: [[x, y], …] } o { curva: [a, control, b] } · rect { x, y, w, h, r } (x, y = centro) · circulo { x, y, r } · flecha { pts | curva } · tachado { x, y, s } · tilde { x, y, s }
//   relleno { pts } (mancha que aparece) · nivel { x, y, w, h, de, a } (líquido que sube o baja: de y a van de 0 a 1; x, y = esquina) · gota { x, y, hasta, cada } (gotas que caen)
//   signo { x, y, e } (un «?») · pulso { x, y, r } (aro que se abre) · texto { x, y, texto, tam }
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { COL, clamp, lerp, mod, rebote, salida, suave } from '../tema';
import { F, Pagina, altoDe, num } from '../comun';
import { FondoMarca } from '../Fondos';

type Pt = [number, number];
const colorDe = (c?: string) => (c === 'tenue' ? 'rgba(247,240,221,0.42)' : c === undefined || c === 'claro' ? COL.crema : COL[c] ?? c);

// ── geometría ──
const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const largoDe = (pts: Pt[]) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);
const dePath = (pts: Pt[], cierra = false) => `M ${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L ')}${cierra ? ' Z' : ''}`;
/** El tramo de una polilínea desde el principio hasta la fracción q de su largo. */
const hasta = (pts: Pt[], q: number): Pt[] => {
  let falta = clamp(q) * largoDe(pts);
  const sal: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i - 1], pts[i]);
    if (falta >= d) { sal.push(pts[i]); falta -= d; } else { const k = d ? falta / d : 0; sal.push([lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]); break; }
  }
  return sal;
};
const acortar = (pts: Pt[], d: number): Pt[] => { const L = largoDe(pts); return L <= d ? pts : hasta(pts, 1 - d / L); };
const curvaDe = (a: Pt, c: Pt, b: Pt, n = 18): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]] as Pt; });
const rectRedondeado = (cx: number, cy: number, w: number, h: number, r: number, n = 5): Pt[] => {
  const pts: Pt[] = [];
  const esquina = (ox: number, oy: number, a0: number) => { for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; pts.push([cx + ox + r * Math.cos(a), cy + oy + r * Math.sin(a)]); } };
  esquina(w / 2 - r, -h / 2 + r, -90); esquina(w / 2 - r, h / 2 - r, 0); esquina(-w / 2 + r, h / 2 - r, 90); esquina(-w / 2 + r, -h / 2 + r, 180);
  pts.push(pts[0]);
  return pts;
};
const circulo = (cx: number, cy: number, r: number, n = 36): Pt[] => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos((2 * Math.PI * i) / n - Math.PI / 2), cy + r * Math.sin((2 * Math.PI * i) / n - Math.PI / 2)] as Pt);
const puntosDe = (e: any): Pt[] => (e.curva ? curvaDe(e.curva[0], e.curva[1], e.curva[2]) : e.pts);

/** Un trazo que se dibuja solo: q = 0 nada, q = 1 entero. */
const Trazo: React.FC<{ pts: Pt[]; q: number; color: string; ancho?: number; guion?: number[]; op?: number }> = ({ pts, q, color, ancho = 7, guion, op = 1 }) => {
  if (q <= 0.001) return null;
  const L = largoDe(pts), dash = guion ? { strokeDasharray: guion.join(' ') } : { strokeDasharray: `${L + 1} ${L + 1}`, strokeDashoffset: L * (1 - q) };
  return <path d={dePath(guion ? hasta(pts, q) : pts)} fill="none" strokeLinecap="round" strokeLinejoin="round" stroke={color} strokeWidth={ancho} opacity={op} {...dash} />;
};

const Elemento: React.FC<{ e: any; t: number }> = ({ e, t }) => {
  const t0 = num(e.m, 0);
  if (t < t0) return null;
  const q = suave((t - t0) / (e.dura ?? 0.6)), op = (e.op ?? 1) * clamp((num(e.fin, 1e9) - t) / 0.25), color = colorDe(e.color), ancho = e.ancho ?? 7;
  if (op <= 0) return null;
  switch (e.tipo) {
    case 'linea': return <Trazo pts={puntosDe(e)} q={q} color={color} ancho={ancho} guion={e.guion} op={op} />;
    case 'rect': return <Trazo pts={rectRedondeado(e.x, e.y, e.w, e.h, e.r ?? 16)} q={q} color={color} ancho={ancho} guion={e.guion} op={op} />;
    case 'circulo': return <Trazo pts={circulo(e.x, e.y, e.r ?? 60)} q={q} color={color} ancho={ancho} op={op} />;
    case 'relleno': return <path d={dePath(e.pts, true)} fill={color} opacity={op * q} />;
    case 'nivel': {
      const h = e.h * lerp(e.de ?? 0, e.a ?? 1, q), y = e.y + e.h - h, o = 5 * Math.sin(t * 5);
      return <path d={`M ${e.x} ${e.y + e.h} L ${e.x} ${y + o} Q ${e.x + e.w * 0.25} ${y - 8} ${e.x + e.w / 2} ${y} T ${e.x + e.w} ${y - o} L ${e.x + e.w} ${e.y + e.h} Z`} fill={color} opacity={op * 0.75 * clamp(h / 6)} />;
    }
    case 'gota': return (
      <g opacity={op}>
        {[0, 1, 2].map((i) => { const p = mod((t - t0) / (e.cada ?? 0.8) + i / 3, 1); return <path key={i} transform={`translate(${e.x + (i - 1) * 16} ${lerp(e.y, e.hasta, p * p)})`} d="M 0 -20 C 8 -6 13 0 13 8 A 13 13 0 0 1 -13 8 C -13 0 -8 -6 0 -20 Z" fill={color} opacity={Math.min(1, p * 6, (1 - p) * 6)} />; })}
      </g>
    );
    case 'flecha': {
      const pts = puntosDe(e), cab = e.cab ?? 24, b = pts[pts.length - 1], a = pts[pts.length - 2], d = dist(a, b) || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, kc = clamp((q - 0.86) / 0.14);
      const x = b[0] - ux * cab * 1.5, y = b[1] - uy * cab * 1.5, s = cab * 0.85;
      return (
        <g opacity={op}>
          <Trazo pts={acortar(pts, cab * 1.2)} q={Math.min(1, q / 0.86)} color={color} ancho={ancho} guion={e.guion} />
          {kc > 0 && <polygon points={`${b[0]},${b[1]} ${x - uy * s},${y + ux * s} ${x + uy * s},${y - ux * s}`} fill={color} stroke={color} strokeWidth={4} strokeLinejoin="round" opacity={kc} />}
        </g>
      );
    }
    case 'tachado': {
      const s = e.s ?? 60, c = colorDe(e.color ?? '#E5484D');
      return <g opacity={op}><Trazo pts={[[e.x - s, e.y - s], [e.x + s, e.y + s]]} q={clamp(q * 2)} color={c} ancho={ancho + 9} /><Trazo pts={[[e.x + s, e.y - s], [e.x - s, e.y + s]]} q={clamp(q * 2 - 1)} color={c} ancho={ancho + 9} /></g>;
    }
    case 'tilde': { const s = e.s ?? 60; return <Trazo pts={[[e.x - s, e.y], [e.x - s * 0.25, e.y + s * 0.7], [e.x + s, e.y - s * 0.7]]} q={q} color={colorDe(e.color ?? 'acento')} ancho={ancho + 9} op={op} />; }
    case 'signo': {
      const gancho = [...curvaDe([-22, -26], [-22, -64], [10, -64]), ...curvaDe([10, -64], [42, -64], [42, -30]).slice(1), ...curvaDe([42, -30], [42, -8], [0, -6]).slice(1), [0, 14] as Pt];
      return <g opacity={op} transform={`translate(${e.x} ${e.y}) scale(${e.e ?? 1})`}><Trazo pts={gancho} q={Math.min(1, q / 0.85)} color={color} ancho={11} />{q > 0.85 && <circle cx={0} cy={42} r={8 * rebote((q - 0.85) / 0.15)} fill={color} />}</g>;
    }
    case 'pulso': { const p = clamp((t - t0) / (e.dura ?? 0.7)); return p >= 1 ? null : <circle cx={e.x} cy={e.y} r={(e.r ?? 80) * (0.35 + 0.65 * salida(p))} fill="none" stroke={color} strokeWidth={ancho} opacity={op * (1 - p)} />; }
    case 'texto': return <text data-critico={e.texto} x={e.x} y={e.y} textAnchor="middle" fontFamily={F.mano} fontWeight={700} fontSize={e.tam ?? 62} fill={color} opacity={op * q}>{e.texto}</text>;
    default: throw new Error(`dibujo: elemento desconocido «${e.tipo}» (linea, rect, circulo, relleno, nivel, gota, flecha, tachado, tilde, signo, pulso, texto)`);
  }
};

export const Dibujo: React.FC<any> = ({ f, t }) => {
  const L = { x: 70, y: 560, w: 940, h: 690 };
  const pasos = [{ t: -1, z: 1, x: L.w / 2, y: L.h / 2 }, ...(f.camara ?? []).map((c: any) => ({ t: num(c.m, 0), z: c.z ?? 1, x: c.x ?? L.w / 2, y: c.y ?? L.h / 2 }))];
  let i = 0;
  while (i + 1 < pasos.length && t >= pasos[i + 1].t) i++;
  const p = i === 0 ? 1 : suave((t - pasos[i].t) / 0.35), a = pasos[Math.max(0, i - 1)], b = pasos[i], z = lerp(a.z, b.z, p);
  const op = (f.atenuar ?? []).reduce((o: number, x: any) => (t >= num(x.m, 0) ? lerp(o, x.op ?? 0.2, suave((t - num(x.m, 0)) / 0.3)) : o), 1);
  return (
    <AbsoluteFill>
      <FondoMarca t={t} />
      <div style={{ position: 'absolute', left: L.x, top: L.y, width: L.w, height: L.h, borderRadius: 30, overflow: 'hidden', background: 'rgba(10,13,17,0.66)', border: '3px solid rgba(247,240,221,0.2)', boxSizing: 'border-box' }}>
        <svg width={L.w} height={L.h}><g opacity={op} transform={`translate(${L.w / 2 - lerp(a.x, b.x, p) * z} ${L.h / 2 - lerp(a.y, b.y, p) * z}) scale(${z})`}>{(f.elementos ?? []).map((e: any, k: number) => <Elemento key={k} e={e} t={t} />)}</g></svg>
      </div>
    </AbsoluteFill>
  );
};

/** La frase que se está diciendo, entera, con la palabra que suena marcada. Se arma sola con la voz (cada palabra trae su número de frase, `f`). */
export const Karaoke: React.FC<any> = ({ c, t, desde, palabras }) => {
  const ta = desde + t, dichas = palabras.filter((w: any) => w.d - 0.06 <= ta), frase = dichas.length ? dichas[dichas.length - 1].f : palabras[0].f;
  const de = palabras.filter((w: any) => w.f === frase), texto = de.map((w: any) => w.p).join(' '), tam = [76, 70, 64, 58, 52, 46].find((s) => Math.ceil((texto.length * 0.54 * s) / 900) <= 3) ?? 42;
  return (
    <div style={{ position: 'absolute', left: 60, width: 960, top: c.y ?? 270, height: 270, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div data-critico={texto} style={{ textAlign: 'center', fontFamily: F.titular, fontWeight: 700, fontSize: tam, lineHeight: 1.12, textWrap: 'balance' } as any}>
        {de.map((w: any, i: number) => {
          const suena = ta >= w.d - 0.04 && (i === de.length - 1 || ta < de[i + 1].d - 0.04);
          return <React.Fragment key={i}>{i > 0 && ' '}<span style={{ display: 'inline-block', padding: '0 0.12em', margin: '0 -0.12em', borderRadius: '0.2em', color: suena ? COL.acento : ta >= w.d ? '#FFFFFF' : 'rgba(255,255,255,0.72)', background: suena ? 'rgba(255,255,255,0.14)' : 'transparent', textShadow: '0 3px 0 rgba(0,0,0,0.35)' }}>{w.p}</span></React.Fragment>;
        })}
      </div>
    </div>
  );
};

export const Recorte: React.FC<any> = ({ c, t }) => {
  const ini = num(c.m, 0);
  if (t < ini || t >= num(c.m2, 1e9)) return null;
  const [x0, y0, x1, y1] = c.recorte, ancho = c.ancho ?? 900, W = ancho / (x1 - x0), H = altoDe(c.img, W), alto = (y1 - y0) * H, k = rebote((t - ini) / 0.34);
  return (
    <div style={{ position: 'absolute', left: (1080 - ancho) / 2, top: (c.y ?? 900) - alto / 2 + (1 - salida((t - ini) / 0.28)) * 220, width: ancho, height: alto, borderRadius: 16, overflow: 'hidden', transform: `scale(${0.92 + 0.08 * k})`, opacity: clamp((t - ini) / 0.06), boxShadow: `0 24px 60px rgba(0,0,0,0.55), 0 0 0 6px ${COL.tinta}` }}>
      <div style={{ position: 'absolute', left: -x0 * W, top: -y0 * H }}><Pagina img={c.img} ancho={W} sombra={false} resaltes={(c.resalta ?? []).map((r: any) => ({ ...r, q: salida((t - num(r.m, ini + 0.3)) / 0.3) }))} /></div>
    </div>
  );
};
