// CAPAS de una escena. `m` = cuándo entra, `m2` = cuándo se va (segundos desde que empieza la escena; en reel.json se escriben como "@palabra").
// Una capa sin `m` ya se ve ENTERA en el primer cuadro de su escena: así el gancho se lee desde el cuadro 0.
// data-critico marca lo que no puede quedar tapado: el render mide su lugar y controles/revisar.py avisa si sale de la zona segura.
import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { COL, clamp, col, conAlfa, lerp, rebote, salida, sobre } from './tema';
import { F, Pagina, Renglones, ajustar, altoDe, nombrePagina, num, vivo } from './comun';
import { Iconos } from './Iconos';

type P = { c: any; t: number; dur: number; marca: any };
const entrada = (t: number, ini: number, seg = 0.24) => (ini === 0 ? 1 : rebote((t - ini) / seg));
const aparece = (t: number, ini: number) => (ini === 0 ? 1 : clamp((t - ini) / 0.05));

/** golpe { texto, estilo: 'banda' | 'lleno' | 'sobre', color, y, alto } — texto enorme con la *clave* marcada. */
const Golpe: React.FC<P> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const ini = num(c.m, 0), l = t - ini, estilo = c.estilo ?? 'banda', acento = col(c.color, COL.acento);
  const { tam, ln } = ajustar(c.texto, c.ancho ?? 960, c.alto ?? 420, c.tam ?? 130);
  const k = ini === 0 ? 1 + 0.1 * (1 - salida(l / 0.16)) : 0.55 + 0.45 * rebote(l / 0.2);
  const q = ini === 0 ? 1 : salida((l - 0.05) / 0.22), sobreColor = estilo !== 'sobre', claro = sobre(acento) === COL.tinta;
  const alto = ln.length * tam * 1.1;
  return (
    <>
      {estilo === 'lleno' && <AbsoluteFill style={{ background: acento, opacity: aparece(t, ini) }}><AbsoluteFill style={{ background: `repeating-conic-gradient(from ${t * 20}deg at 50% 50%, rgba(255,255,255,0.16) 0deg 8deg, rgba(255,255,255,0) 8deg 16deg)` }} /></AbsoluteFill>}
      <div style={{ position: 'absolute', left: 0, width: 1080, top: c.y ?? 800, transform: `translateY(-50%) scale(${k})`, opacity: aparece(t, ini) }}>
        {estilo === 'banda' && <div style={{ position: 'absolute', left: -60, right: -60, top: -tam * 0.22, height: alto + tam * 0.44, background: acento, transform: 'rotate(-2.2deg)', boxShadow: '0 14px 0 rgba(0,0,0,0.3)', borderTop: `6px solid ${COL.tinta}`, borderBottom: `6px solid ${COL.tinta}` }} />}
        <div data-critico={c.texto} style={{ position: 'relative', width: 'max-content', margin: '0 auto' }}>
          <Renglones ln={ln} tam={tam} q={() => q} color={sobreColor ? sobre(acento) : '#FFFFFF'} marcador={sobreColor ? (claro ? '#FFFFFF' : COL.crema) : acento} sombra={!sobreColor} />
        </div>
      </div>
    </>
  );
};

/** chip { texto, icono, color, y } — pastilla. */
const Chip: React.FC<P> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const ini = num(c.m, 0), n = String(c.texto).length;
  const tam = c.tam ?? Math.min(62, Math.floor((c.icono ? 720 : 820) / (n * 0.54)));
  return (
    <div style={{ position: 'absolute', left: 0, width: 1080, top: c.y ?? 420, textAlign: 'center', transform: `translateY(-50%) scale(${0.6 + 0.4 * entrada(t, ini)})`, opacity: aparece(t, ini) }}>
      <span data-critico={c.texto} style={{ display: 'inline-flex', alignItems: 'center', gap: 20, padding: `14px 42px 16px ${c.icono ? 20 : 42}px`, borderRadius: 999, background: COL.crema, border: `6px solid ${COL.tinta}`, boxShadow: '0 12px 0 rgba(0,0,0,0.3)', fontFamily: F.texto, fontWeight: 700, fontSize: tam, lineHeight: 1.15, color: COL.tinta, whiteSpace: 'nowrap' }}>
        {c.icono && <span style={{ width: 84, height: 84, borderRadius: '50%', background: col(c.color, COL.azul), display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: `4px solid ${COL.tinta}` }}><Iconos nombre={c.icono} t={t - ini} tam={56} color="blanco" /></span>}
        {c.texto}
      </span>
    </div>
  );
};

/** nota { texto, y, tam, color } — letra manuscrita que se escribe sola. */
const Nota: React.FC<P> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const ini = num(c.m, 0), texto = String(c.texto), n = ini === 0 ? texto.length : Math.min(texto.length, Math.floor((t - ini) * 34));
  return (
    <div style={{ position: 'absolute', left: 0, width: 1080, top: c.y ?? 400, textAlign: 'center', transform: `translateY(-50%) rotate(${c.rot ?? -1.5}deg)`, fontFamily: F.mano, fontWeight: 700, fontSize: c.tam ?? 84, lineHeight: 1.05, color: col(c.color, COL.acento), whiteSpace: 'pre-wrap', textShadow: '0 4px 0 rgba(0,0,0,0.3)' }}>
      <span data-critico={texto}>{texto.slice(0, n)}<span style={{ opacity: 0 }}>{texto.slice(n)}</span></span>
    </div>
  );
};

/** contador { de, a, antes, despues, m2cuenta, y, tam } — número que sube y pega un golpe al llegar (llega en `llega`). */
const Contador: React.FC<P> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const ini = num(c.m, 0), fin = Math.max(ini + 0.3, num(c.llega, ini + 1)), tam = c.tam ?? 190;
  const valor = Math.round(lerp(c.de ?? 0, c.a, salida((t - ini) / (fin - ini))));
  return (
    <div style={{ position: 'absolute', left: 0, width: 1080, top: c.y ?? 600, textAlign: 'center', transform: `translateY(-50%) scale(${(0.7 + 0.3 * entrada(t, ini)) * (t >= fin ? 1 + 0.08 * Math.max(0, 1 - (t - fin) / 0.2) : 1)})`, fontFamily: F.titular, fontWeight: 700, fontSize: tam, lineHeight: 1, color: col(c.color, COL.acento), textShadow: `0 ${tam * 0.05}px 0 rgba(0,0,0,0.4)`, whiteSpace: 'nowrap' }}>
      <span data-critico={`${c.antes ?? ''}${c.a}${c.despues ?? ''}`}>{c.antes ?? ''}{valor}{c.despues ?? ''}</span>
    </div>
  );
};

/** icono { nombre, x, y, tam, color, rot } — dibujito que se mece. */
const Icono: React.FC<P> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const ini = num(c.m, 0), tam = c.tam ?? 220;
  return <div style={{ position: 'absolute', left: (c.x ?? 540) - tam / 2, top: (c.y ?? 600) - tam / 2, transform: `scale(${0.3 + 0.7 * entrada(t, ini, 0.3)}) rotate(${(c.rot ?? 0) + 4 * Math.sin((t - ini) * 7)}deg)`, opacity: aparece(t, ini), filter: 'drop-shadow(0 10px 0 rgba(0,0,0,0.3))' }}><Iconos nombre={c.nombre} t={t - ini} tam={tam} color={c.color} extra={c.extra} /></div>;
};

/** globo { texto, lado: 'izq' | 'der', y, color } — globo de conversación. */
const Globo: React.FC<P> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const ini = num(c.m, 0), izq = c.lado !== 'der', fondo = col(c.color, COL.crema), lado = izq ? 'left' : 'right';
  return (
    <div style={{ position: 'absolute', top: c.y ?? 500, [lado]: 60, transform: `scale(${0.5 + 0.5 * entrada(t, ini)})`, transformOrigin: izq ? '0% 100%' : '100% 100%', opacity: aparece(t, ini) }}>
      <div data-critico={c.texto} style={{ position: 'relative', padding: '28px 40px', borderRadius: 48, background: fondo, border: `7px solid ${COL.tinta}`, boxShadow: '0 14px 0 rgba(0,0,0,0.3)', fontFamily: F.texto, fontWeight: 700, fontSize: c.tam ?? (String(c.texto).length > 40 ? 54 : 70), lineHeight: 1.14, color: sobre(fondo), maxWidth: 800 }}>
        {c.texto}
        <svg width={70} height={60} viewBox="0 0 70 60" style={{ position: 'absolute', bottom: -52, [lado]: 64, transform: izq ? 'none' : 'scaleX(-1)' }}><path d="M 4 0 L 4 54 L 62 0" fill={fondo} stroke={COL.tinta} strokeWidth={7} strokeLinejoin="round" /><rect x={0} y={-4} width={70} height={7} fill={fondo} /></svg>
      </div>
    </div>
  );
};

const DIR: Record<string, [number, number]> = { abajo: [0, 1], arriba: [0, -1], izq: [-1, 0], der: [1, 0] };
/** pagina { img, x, y, ancho, rot, viene, resalta } — la página real como hoja suelta (x, y = centro). */
const PaginaCapa: React.FC<P> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const ini = num(c.m, 0), ancho = c.ancho ?? 620, alto = altoDe(c.img, ancho), [dx, dy] = DIR[c.viene ?? 'abajo'] ?? DIR.abajo;
  const lejos = ini === 0 ? 0 : 1 - salida((t - ini) / 0.26), vida = 1 + 0.012 * (t - ini);
  const resaltes = (c.resalta ?? []).map((r: any) => ({ ...r, q: salida((t - num(r.m, ini + 0.3)) / 0.3) }));
  return <div style={{ position: 'absolute', left: (c.x ?? 540) - ancho / 2 + dx * lejos * 1200, top: (c.y ?? 800) - alto / 2 + dy * lejos * 1800, transform: `rotate(${c.rot ?? 0}deg) scale(${vida})` }}><Pagina img={c.img} ancho={ancho} resaltes={resaltes} /></div>;
};

/** celular { paginas: [1, 3], tiempos: [0, "@palabra"], alto, x, y, aviso: { texto, m } } — teléfono genérico con el PDF que se desliza. */
const Celular: React.FC<P> = ({ c, t, dur, marca }) => {
  if (!vivo(c, t, dur)) return null;
  const ini = num(c.m, 0), l = t - ini, alto = c.alto ?? 960, ancho = Math.round(alto * 0.49), bisel = Math.round(alto * 0.022), sw = ancho - 2 * bisel, sh = alto - 2 * bisel;
  const BARRA = 58, altos = c.paginas.map((p: any) => altoDe(p, sw)), tops: number[] = [];
  altos.reduce((y: number, h: number, i: number) => { tops[i] = y; return y + h + 16; }, BARRA);
  const pasos = c.paginas.map((_: any, i: number) => (i === 0 ? 0 : num(c.tiempos?.[i], ini + i * 0.9) - ini));
  let i = 0;
  while (i + 1 < pasos.length && l >= pasos[i + 1]) i++;
  const corre = lerp(tops[Math.max(0, i - 1)], tops[i], i === 0 ? 1 : salida((l - pasos[i]) / 0.28)) - BARRA + 8 * Math.max(0, l - pasos[i] - 0.28);
  const n = Number(/p(\d+)/.exec(nombrePagina(c.paginas[i]))?.[1] ?? 1), avisoT = num(c.aviso?.m, 1e9), ka = rebote((t - avisoT) / 0.3);
  return (
    <div style={{ position: 'absolute', left: (c.x ?? 540) - ancho / 2, top: (c.y ?? 780) - alto / 2 + (ini === 0 ? 0 : (1 - salida(l / 0.3)) * 1400), width: ancho, height: alto, borderRadius: alto * 0.07, background: '#121417', boxShadow: '0 30px 70px rgba(0,0,0,0.6), inset 0 0 0 3px #3A3F46', transform: `rotate(${c.rot ?? 0}deg)` }}>
      <div style={{ position: 'absolute', left: bisel, top: bisel, width: sw, height: sh, borderRadius: alto * 0.07 - bisel, overflow: 'hidden', background: '#E9E6DE' }}>
        {c.paginas.map((p: any, j: number) => <Img key={j} src={staticFile(`img/${nombrePagina(p)}`)} style={{ position: 'absolute', left: 0, top: tops[j] - corre, width: sw, height: altos[j], boxShadow: '0 4px 14px rgba(0,0,0,0.25)' }} />)}
        <div style={{ position: 'absolute', left: 0, top: 0, width: sw, height: BARRA, background: 'rgba(24,28,33,0.95)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '0 22px', boxSizing: 'border-box', fontFamily: F.texto, fontWeight: 700, fontSize: 22, color: '#fff', whiteSpace: 'nowrap' }}>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{marca.nombre}.pdf</span>
          <span style={{ color: sobre(COL.acento), background: COL.acento, borderRadius: 20, padding: '3px 12px' }}>{n} / {marca.total_paginas}</span>
        </div>
        {t >= avisoT && (
          <div data-critico={c.aviso.texto} style={{ position: 'absolute', left: 16, right: 16, top: 76, transform: `translateY(${(1 - ka) * -120}px)`, background: '#fff', borderRadius: 26, padding: '16px 20px', boxShadow: '0 12px 30px rgba(0,0,0,0.35)', display: 'flex', gap: 14, alignItems: 'center', fontFamily: F.texto, fontWeight: 700, fontSize: 26, lineHeight: 1.2, color: COL.tinta }}>
            <div style={{ flex: 'none' }}><Iconos nombre="mail" t={t - avisoT} tam={58} /></div>{c.aviso.texto}
          </div>
        )}
      </div>
    </div>
  );
};

/** lista { items: [{ texto, m, mal }], y, tam } — renglones con tilde (o cruz si mal: true) que entran de a uno. */
const Lista: React.FC<P> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const items: any[] = c.items, largo = Math.max(...items.map((x) => String(x.texto).length)), tam = c.tam ?? Math.min(60, Math.floor(760 / (largo * 0.54))), fila = tam * 1.5 + 44;
  return (
    <div style={{ position: 'absolute', left: 80, width: 920, top: (c.y ?? 800) - (items.length * fila) / 2 }}>
      {items.map((it, i) => {
        const ti = num(it.m, num(c.m, 0) + i * 0.4), k = entrada(t, ti, 0.26);
        if (t < ti) return <div key={i} style={{ height: fila }} />;
        return (
          <div key={i} style={{ height: fila }}>
            <span data-critico={it.texto} style={{ display: 'inline-flex', alignItems: 'center', gap: 20, padding: '10px 30px 12px 14px', borderRadius: 999, background: COL.crema, border: `5px solid ${COL.tinta}`, boxShadow: '0 10px 0 rgba(0,0,0,0.3)', transform: `translateX(${(1 - k) * 300}px)`, opacity: aparece(t, ti), fontFamily: F.texto, fontWeight: 700, fontSize: tam, color: COL.tinta, whiteSpace: 'nowrap' }}>
              <svg width={tam * 1.2} height={tam * 1.2} viewBox="0 0 34 34"><circle cx={17} cy={17} r={17} fill={it.mal ? COL.rojo : COL.verde} /><path d={it.mal ? 'M 10 10 L 24 24 M 24 10 L 10 24' : 'M 8 18 L 15 25 L 27 10'} fill="none" stroke="#fff" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" /></svg>
              {it.texto}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const CAPAS: Record<string, React.FC<any>> = { golpe: Golpe, chip: Chip, nota: Nota, contador: Contador, icono: Icono, globo: Globo, pagina: PaginaCapa, celular: Celular, lista: Lista };
