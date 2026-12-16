// FORMATO QUIZ: una pregunta con 3 opciones, 3 segundos de cuenta con la voz callada (un «hueco» en reel.json) y la respuesta en verde con la página del libro.
//   quiz { rotulo, pregunta, opciones: [a, b, c], correcta: 0-2, cuenta: "@hueco.cuenta", revela: "@palabra", fuente: "Página 4" }
import React from 'react';
import { COL, clamp, lerp, rebote, salida, sobre } from '../tema';
import { F, num, vivo } from '../comun';

const BASE = 1250, FILA = 88, GAP = 12, ENC = 80, LH = 56, OPC = 3 * FILA + 2 * GAP, CHICA = OPC + 52;
const renglones = (s: string, tam: number, ancho: number) => {
  const max = ancho / (tam * 0.54);
  let n = 1, l = 0;
  for (const w of s.split(' ')) { if (l && l + 1 + w.length > max) { n++; l = 0; } l += (l ? 1 : 0) + w.length; }
  return n;
};

export const Quiz: React.FC<any> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const ini = num(c.m, 0), tRev = num(c.revela, 1e9), tc = t - num(c.cuenta, 1e9), r = salida((t - tRev) / 0.3);
  const lineas = renglones(c.pregunta, 48, 900), lleno = ENC + 44 + lineas * LH + CHICA - 20, alto = lerp(lleno, CHICA, r);
  const sube = ini === 0 ? 0 : (1 - salida((t - ini) / 0.3)) * 120, n = Math.min(2, Math.max(0, Math.floor(tc)));
  const ancho = Math.max(...c.opciones.map((o: string) => o.length)), tamOpc = Math.min(42, Math.floor(800 / (ancho * 0.54)));
  const kc = rebote((t - tRev - 0.14) / 0.3), CIRC = 2 * Math.PI * 70;
  return (
    <>
      <div data-critico={c.pregunta} style={{ position: 'absolute', left: 50, width: 980, top: BASE - alto + sube, height: alto, boxSizing: 'border-box', borderRadius: 34, background: COL.fondo, border: `6px solid ${COL.crema}`, boxShadow: '0 20px 0 rgba(0,0,0,0.32), 0 0 60px rgba(0,0,0,0.35)', overflow: 'hidden' }}>
        <div style={{ opacity: clamp(1 - 2.2 * r) }}>
          <div style={{ height: ENC, background: COL.acento, color: sobre(COL.acento), display: 'flex', alignItems: 'center', padding: '0 34px', fontFamily: F.texto, fontWeight: 700, fontSize: 34, letterSpacing: 3 }}>{c.rotulo}</div>
          <div style={{ padding: '22px 30px 0', fontFamily: F.texto, fontWeight: 700, fontSize: 48, lineHeight: `${LH}px`, color: COL.crema }}>{c.pregunta}</div>
        </div>
        <div style={{ position: 'absolute', left: 28, right: 28, bottom: 20, height: OPC }}>
          {c.opciones.map((o: string, i: number) => {
            const bien = i === c.correcta && r > 0, mal = i !== c.correcta && r > 0, q = rebote((t - ini - 0.1 * i) / 0.26);
            return (
              <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: i * (FILA + GAP), height: FILA, boxSizing: 'border-box', borderRadius: 24, background: bien ? COL.okFondo : COL.crema, border: `5px solid ${bien ? COL.verde : COL.tinta}`, display: 'flex', alignItems: 'center', gap: 20, padding: '0 22px', transform: `scale(${0.82 + 0.18 * q + (bien ? 0.02 * r : 0)})`, opacity: mal ? 1 - 0.66 * r : 1, fontFamily: F.texto, fontWeight: 700, color: COL.tinta }}>
                <span style={{ width: 54, height: 54, flex: 'none', borderRadius: '50%', boxSizing: 'border-box', border: `5px solid ${bien ? COL.verde : COL.tinta}`, background: bien ? COL.verde : 'transparent', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 30 }}>
                  {bien ? <svg width={32} height={32} viewBox="0 0 34 34"><path d="M 5 18 L 14 27 L 30 7" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /></svg> : 'abc'[i]}
                </span>
                <span style={{ fontSize: tamOpc, whiteSpace: 'nowrap' }}>{o}</span>
              </div>
            );
          })}
        </div>
      </div>
      {tc >= 0 && t < tRev + 0.18 && (
        <div style={{ position: 'absolute', left: 820, top: BASE - lleno - 110, width: 176, height: 176, transform: `scale(${rebote(tc / 0.3) * (1 - clamp((t - tRev) / 0.18))})` }}>
          <svg width={176} height={176}>
            <circle cx={88} cy={88} r={85} fill="#14181D" stroke={COL.crema} strokeWidth={6} />
            <circle cx={88} cy={88} r={70} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={16} />
            <circle cx={88} cy={88} r={70} fill="none" stroke={n === 2 ? COL.rojo : COL.acento} strokeWidth={16} strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC * clamp(tc / 3)} transform="rotate(-90 88 88)" />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.titular, fontWeight: 700, fontSize: 104, lineHeight: 1, color: '#fff', transform: `scale(${0.7 + 0.3 * rebote((tc % 1) / 0.26)})` }}>{3 - n}</div>
        </div>
      )}
      {c.fuente && t >= tRev + 0.14 && (
        <div style={{ position: 'absolute', left: 0, width: 1080, top: BASE - CHICA - 26, transform: `translateY(-100%) scale(${0.5 + 0.5 * kc})`, transformOrigin: '50% 100%', textAlign: 'center' }}>
          <span data-critico={c.fuente} style={{ display: 'inline-block', padding: '12px 38px 16px', borderRadius: 999, background: COL.acento, border: `6px solid ${COL.tinta}`, boxShadow: '0 12px 0 rgba(0,0,0,0.32)', fontFamily: F.texto, fontWeight: 700, fontSize: 48, lineHeight: 1.1, color: sobre(COL.acento), whiteSpace: 'nowrap' }}>{c.fuente}</span>
        </div>
      )}
    </>
  );
};
