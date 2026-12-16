// EL CIERRE: la tapa real del libro, el nombre, la bajada y el botón. Todo sale de config/ebook.json. A 1,25 s hay un segundo golpe (el fondo pasa al color de acento).
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { COL, clamp, rebote, salida, sobre } from './tema';
import { F, Pagina, Renglones, ZONA, ajustar, tamDe } from './comun';
import { FondoMarca, Rayos } from './Fondos';

export const Cierre: React.FC<{ t: number; marca: any }> = ({ t, marca }) => {
  const golpe = t >= 1.25, g = rebote((t - 1.25) / 0.28), texto = golpe ? sobre(COL.acento) : '#FFFFFF';
  const [w, h] = tamDe(marca.tapa ?? 1), ancho = Math.min(520, (620 * w) / h), kb = rebote((t - 0.3) / 0.3);
  const { tam, ln } = ajustar(marca.nombre, 940, 190, 92, 44);
  const tamBoton = Math.min(66, Math.floor(700 / (String(marca.boton).length * 0.5)));
  return (
    <AbsoluteFill>
      {golpe ? <Rayos t={t} color={COL.acento} fuerza={0.22} /> : <FondoMarca t={t} />}
      <div style={{ position: 'absolute', left: (1080 - ancho) / 2, top: 262, transform: `rotate(-3deg) scale(${(0.75 + 0.25 * rebote(t / 0.34)) * (golpe ? 1 + 0.1 * (1 - g) : 1)})` }}><Pagina img={marca.tapa ?? 1} ancho={ancho} /></div>
      <div style={{ position: 'absolute', left: 0, width: 1080, top: 920, height: 330, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: salida(t / 0.3) }}>
        <div data-critico={marca.nombre}><Renglones ln={ln} tam={tam} color={texto} sombra={!golpe} /></div>
        {marca.bajada && <div data-critico={marca.bajada} style={{ fontFamily: F.texto, fontWeight: 700, fontSize: Math.min(42, Math.floor(860 / (marca.bajada.length * 0.54))), lineHeight: 1.1, color: golpe ? '#fff' : sobre(COL.acento), background: golpe ? COL.tinta : COL.acento, padding: '7px 24px 10px', borderRadius: 12, whiteSpace: 'nowrap' }}>{marca.bajada}</div>}
      </div>
      <div style={{ position: 'absolute', left: 0, width: 1080, top: ZONA.subtitulo, textAlign: 'center', transform: `translateY(-50%) scale(${(0.5 + 0.5 * kb) * (1 + 0.04 * Math.sin(t * 9))})`, opacity: clamp((t - 0.3) / 0.06) }}>
        <span data-critico={marca.boton} style={{ display: 'inline-flex', alignItems: 'center', gap: 22, padding: '18px 50px 22px', borderRadius: 999, background: COL.boton, border: `7px solid ${COL.tinta}`, boxShadow: '0 12px 0 rgba(0,0,0,0.35)', fontFamily: F.titular, fontWeight: 700, fontSize: tamBoton, lineHeight: 1.1, color: sobre(COL.boton), whiteSpace: 'nowrap' }}>
          {marca.boton}
          <svg width={58} height={58} viewBox="0 0 70 70" style={{ transform: `translateX(${7 * Math.sin(t * 9)}px)` }}><path d="M 8 35 H 52 M 34 14 L 56 35 L 34 56" fill="none" stroke={sobre(COL.boton)} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
      </div>
      {golpe && <AbsoluteFill style={{ background: '#fff', opacity: 0.75 * Math.pow(clamp(1 - (t - 1.25) / 0.14), 2) }} />}
    </AbsoluteFill>
  );
};
