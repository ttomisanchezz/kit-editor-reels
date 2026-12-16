// FORMATO LISTA DE 3: por cada ítem, un número enorme que ocupa la pantalla justo cuando la voz lo dice y se achica a una insignia; entra la frase y, en una
// ventana (fondo "ventana"), la página real del libro. Al final, los tres juntos.
//   numero  { etiqueta: "1", texto: "FRASE *CLAVE*", entra: "@palabra" (cuándo se achica), pinta: "@palabra" (cuándo se marca la clave) }
//   portada { texto: "3" }  la insignia grande del gancho
//   resumen { items: [{ etiqueta, texto, chip, m }] }
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { COL, clamp, lerp, rebote, salida, sobre } from '../tema';
import { F, Renglones, ajustar, num, vivo } from '../comun';

const Cifra: React.FC<{ n: string; cx: number; cy: number; tam: number }> = ({ n, cx, cy, tam }) => (
  <div style={{ position: 'absolute', left: cx - 600, width: 1200, top: cy, transform: 'translateY(-50%)', textAlign: 'center', fontFamily: F.titular, fontWeight: 700, fontSize: tam, lineHeight: 1, color: sobre(COL.acento) }}>{n}</div>
);

export const Portada: React.FC<any> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const W = c.ancho ?? 430, H = W * 1.1, l = t - num(c.m, 0);
  return (
    <div style={{ position: 'absolute', left: (1080 - W) / 2, top: c.y ?? 290, width: W, height: H, transform: `rotate(${-3 + 1.4 * Math.sin(t * 3.2)}deg) scale(${1 + 0.1 * (1 - salida(l / 0.16))})` }}>
      <div data-critico={c.texto} style={{ position: 'absolute', inset: 0, background: COL.acento, borderRadius: 46, border: `8px solid ${COL.tinta}`, boxShadow: '0 18px 0 rgba(0,0,0,0.35)', boxSizing: 'border-box' }} />
      <Cifra n={String(c.texto)} cx={W / 2} cy={H / 2} tam={W * 1.2} />
    </div>
  );
};

export const Numero: React.FC<any> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const ini = num(c.m, 0), l = t - ini, B = { x: 60, y: c.y ?? 290, w: 290, h: 310 };
  const tB = num(c.entra, ini + 0.6), p = salida((t - tB) / 0.3);
  const xF = B.x + B.w + 34, wF = 1030 - xF, { tam, ln } = ajustar(String(c.texto), wF, B.h, 84);
  const kA = ini === 0 ? 1 + 0.14 * (1 - salida(l / 0.18)) : 0.5 + 0.5 * rebote(l / 0.24), kf = rebote((t - tB - 0.14) / 0.3);
  return (
    <>
      <div style={{ position: 'absolute', left: lerp(0, B.x, p), top: lerp(0, B.y, p), width: lerp(1080, B.w, p), height: lerp(1920, B.h, p), background: COL.acento, borderRadius: 40 * p, border: `${8 * p}px solid ${COL.tinta}`, boxSizing: 'border-box', boxShadow: `0 ${16 * p}px 0 rgba(0,0,0,${0.35 * p})`, overflow: 'hidden' }}>
        <AbsoluteFill style={{ opacity: 1 - p, background: `repeating-conic-gradient(from ${t * 20}deg at 50% 45%, rgba(255,255,255,0.18) 0deg 8deg, rgba(255,255,255,0) 8deg 16deg)` }} />
      </div>
      <Cifra n={String(c.etiqueta)} cx={lerp(540, B.x + B.w / 2, p)} cy={lerp(800, B.y + B.h / 2, p)} tam={lerp(900, 340, p) * (t < tB ? kA : 1)} />
      {t >= tB + 0.14 && (
        <div style={{ position: 'absolute', left: xF, width: wF, top: B.y, height: B.h, display: 'flex', alignItems: 'center', transform: `translateX(${(1 - kf) * 70}px)`, opacity: clamp((t - tB - 0.14) / 0.06) }}>
          <div data-critico={c.texto}><Renglones ln={ln} tam={tam} centrado={false} q={() => salida((t - num(c.pinta, tB + 0.5)) / 0.25)} /></div>
        </div>
      )}
    </>
  );
};

export const Resumen: React.FC<any> = ({ c, t, dur }) => {
  if (!vivo(c, t, dur)) return null;
  const items: any[] = c.items, alto = c.fila ?? 230, gap = 20, y0 = c.y ?? 420, lado = alto - 44;
  return (
    <>
      {items.map((it, i) => {
        const ti = num(it.m, num(c.m, 0) + 0.3 * i);
        if (t < ti) return null;
        const k = rebote((t - ti) / 0.34), { tam, ln } = ajustar(String(it.texto), 900 - lado - 40, it.chip ? alto - 110 : alto - 40, 64, 34);
        return (
          <div key={i} style={{ position: 'absolute', left: 70, width: 940, top: y0 + i * (alto + gap), height: alto, transform: `translateX(${(1 - k) * 760}px)`, display: 'flex', alignItems: 'center', gap: 28, padding: '0 22px', boxSizing: 'border-box', borderRadius: 30, background: 'rgba(14,18,22,0.84)', border: '4px solid rgba(255,255,255,0.22)' }}>
            <div style={{ position: 'relative', width: lado, height: lado, flex: 'none', borderRadius: 28, background: COL.acento, border: `6px solid ${COL.tinta}`, boxSizing: 'border-box' }}><Cifra n={String(it.etiqueta)} cx={lado / 2 - 6} cy={lado / 2 - 6} tam={lado * 0.8} /></div>
            <div data-critico={it.texto} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
              <Renglones ln={ln} tam={tam} centrado={false} />
              {it.chip && <div style={{ padding: '3px 20px 5px', borderRadius: 999, background: COL.crema, border: `4px solid ${COL.tinta}`, fontFamily: F.texto, fontWeight: 700, fontSize: 32, lineHeight: 1.15, color: COL.tinta, whiteSpace: 'nowrap' }}>{it.chip}</div>}
            </div>
          </div>
        );
      })}
    </>
  );
};
