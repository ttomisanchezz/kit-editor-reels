// FORMATO ANTES Y DESPUÉS: la primera mitad en gris con el cartel «ANTES»; en la palabra «Después» el color vuelve con un barrido y el cartel cambia.
// El «después» es una forma de hacer las cosas, nunca un resultado prometido.
//   gris   { vuelve: 0.1 }  apaga todo lo que está dibujado antes en la lista de capas (sin `vuelve`, queda gris toda la escena)
//   cartel { texto: "ANTES", tipo: "antes" | "despues" }
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { COL, clamp, lerp, rebote, sobre, suave } from '../tema';
import { F, num, vivo } from '../comun';

export const Gris: React.FC<any> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const p = clamp((t - num(c.vuelve, 1e9)) / (c.barrido ?? 0.5));
  if (p >= 1) return null;
  const x = lerp(-354, 1094, suave(p)), A = Math.min(x + 340, 1100), D = Math.min(x, 1100), filtro = 'grayscale(1) contrast(0.84) brightness(0.92)';
  return (
    <>
      <AbsoluteFill style={{ backdropFilter: filtro, WebkitBackdropFilter: filtro, background: 'rgba(20,24,29,0.16)', clipPath: p > 0 ? `polygon(${A}px 0px, 1100px 0px, 1100px 1920px, ${D}px 1920px)` : undefined }} />
      {p > 0 && <AbsoluteFill style={{ background: COL.acento, clipPath: `polygon(${A - 30}px 0px, ${A}px 0px, ${D}px 1920px, ${D - 30}px 1920px)`, opacity: 1 - 0.7 * suave(p) }} />}
    </>
  );
};

export const Cartel: React.FC<any> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const ini = num(c.m, 0), l = t - ini, fondo = c.tipo === 'despues' ? COL.acento : '#C9CDD3';
  return (
    <div style={{ position: 'absolute', left: 290, width: 500, top: c.y ?? 320, transform: `translateY(-50%) rotate(-2deg) scale(${ini === 0 ? 1 : 0.55 + 0.45 * rebote(l / 0.3)})` }}>
      <div data-critico={c.texto} style={{ padding: '10px 20px 14px', borderRadius: 22, background: fondo, border: `7px solid ${COL.tinta}`, boxShadow: '0 12px 0 rgba(0,0,0,0.32)', textAlign: 'center', fontFamily: F.titular, fontWeight: 700, fontSize: 74, lineHeight: 1.05, letterSpacing: 4, color: sobre(fondo), whiteSpace: 'nowrap' }}>{c.texto}</div>
    </div>
  );
};
