// FORMATO TITULAR: el gancho como tapa de nota (velo oscuro, letras enormes, barra de acento que se dibuja) y, cuando la voz lo termina,
// baja a un cartel chico arriba que queda hasta el cierre. Va en reel.json al nivel de arriba: "titular": { "texto": "…\n*CLAVE*", "hasta": "@palabra" }.
import React from 'react';
import { COL, clamp, lerp, rebote, salida, suave } from '../tema';
import { F, Renglones, ZONA, ajustar } from '../comun';

export const Titular: React.FC<{ c: any; t: number; fin: number }> = ({ c, t, fin }) => {
  const u = clamp((t - c.hasta) / 0.45), grande = t < c.hasta + 0.45, chico = t >= c.hasta + 0.14 && t < fin;
  const { tam, ln } = ajustar(c.texto, 960, 620, 124), yG = c.y ?? 760;
  const partes = String(c.texto).replace(/\n/g, ' ').split('*'), largo = partes.join('').length;
  const k = rebote((t - c.hasta - 0.14) / 0.28);
  return (
    <>
      {grande && (
        <>
          <div style={{ position: 'absolute', inset: -80, background: '#000', opacity: (c.velo ?? 0.7) * (1 - suave(u)) }} />
          <div style={{ position: 'absolute', left: 0, width: 1080, top: yG, transform: `translateY(-50%) translateY(${lerp(0, (ZONA.arriba + 20 - yG) * 0.8, Math.pow(u, 1.6))}px) scale(${(1 + 0.1 * (1 - salida(t / 0.2))) * lerp(1, 0.42, suave(u))})`, opacity: 1 - clamp((u - 0.15) / 0.45) }}>
            <div data-critico={partes.join('')} style={{ width: 'max-content', margin: '0 auto' }}>
              <div style={{ height: 16, background: COL.acento, transformOrigin: 'left center', transform: `scaleX(${lerp(0.25, 1, salida(t / 0.3))})`, marginBottom: tam * 0.2, borderRadius: 3 }} />
              <Renglones ln={ln} tam={tam} />
            </div>
          </div>
        </>
      )}
      {chico && (
        <div style={{ position: 'absolute', left: 0, width: 1080, top: ZONA.arriba + 10, textAlign: 'center', transform: `scaleY(${0.7 + 0.3 * k})`, transformOrigin: '50% 0%', opacity: clamp((t - c.hasta - 0.14) / 0.12) }}>
          <span data-critico={`cartel: ${partes.join('')}`} style={{ display: 'inline-block', padding: '8px 20px 9px', background: '#14181D', borderTop: `5px solid ${COL.acento}`, borderRadius: '0 0 10px 10px', fontFamily: F.titular, fontWeight: 700, fontSize: Math.min(40, Math.floor(900 / (largo * 0.62))), lineHeight: 1.1, textTransform: 'uppercase', color: '#fff', whiteSpace: 'nowrap' }}>
            {partes.map((p, i) => <span key={i} style={{ color: i % 2 ? COL.acento : undefined }}>{p}</span>)}
          </span>
        </div>
      )}
    </>
  );
};
