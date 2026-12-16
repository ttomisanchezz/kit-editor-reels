// Íconos dibujados con código (sin logos ni marcas). Cada uno es un SVG de 100×100 que se escala a `tam` px; `t` = segundos desde que entra.
import React from 'react';
import { COL, clamp, col, lerp, rebote, salida, suave } from './tema';

type Props = { nombre: string; t: number; tam: number; color?: string; extra?: any };
const TINTA = '#2A231C';
const F = '"Titular", "Georgia", serif';

const Reloj: React.FC<Props> = ({ t, color, extra }) => {
  const horas = extra?.horas ?? 4, dur = extra?.dur ?? 1.5;
  const p = suave(t / dur);
  const acento = col(color, TINTA);
  const minuto = horas * 360 * p, hora = horas * 30 * p;
  const marcas = Array.from({ length: 12 }).map((_, i) => {
    const a = (i * 30 * Math.PI) / 180;
    return <line key={i} x1={50 + 36 * Math.sin(a)} y1={52 - 36 * Math.cos(a)} x2={50 + (i % 3 === 0 ? 29 : 32) * Math.sin(a)} y2={52 - (i % 3 === 0 ? 29 : 32) * Math.cos(a)} stroke={acento} strokeWidth={i % 3 === 0 ? 3.4 : 2} strokeLinecap="round" />;
  });
  return (
    <g>
      <circle cx={26} cy={14} r={11} fill={acento} /><circle cx={74} cy={14} r={11} fill={acento} />
      <circle cx={50} cy={52} r={44} fill="#FFFFFF" stroke={acento} strokeWidth={6} />
      {marcas}
      <line x1={50} y1={52} x2={50 + 20 * Math.sin((hora * Math.PI) / 180)} y2={52 - 20 * Math.cos((hora * Math.PI) / 180)} stroke={TINTA} strokeWidth={5.5} strokeLinecap="round" />
      <line x1={50} y1={52} x2={50 + 31 * Math.sin((minuto * Math.PI) / 180)} y2={52 - 31 * Math.cos((minuto * Math.PI) / 180)} stroke="#E94F64" strokeWidth={4} strokeLinecap="round" />
      <circle cx={50} cy={52} r={4.5} fill={TINTA} />
    </g>
  );
};

// Un celular genérico apagado (rectángulo con esquinas redondeadas), sin pantalla real, que se va inclinando y apagando.
const Celular: React.FC<Props> = ({ t, color }) => {
  const p = suave(t / 1.2);
  const acento = col(color, '#66727F');
  return (
    <g transform={`translate(0 ${p * 10}) rotate(${p * 16} 50 50)`} opacity={lerp(1, 0.55, p)}>
      <rect x={28} y={6} width={44} height={88} rx={9} fill="#2B3646" stroke={acento} strokeWidth={4} />
      <rect x={33} y={16} width={34} height={64} rx={3} fill="#0F1620" />
      <rect x={43} y={9.5} width={14} height={3} rx={1.5} fill={acento} />
      <circle cx={50} cy={87} r={3} fill="none" stroke={acento} strokeWidth={1.6} />
      <text x={64} y={22} fontFamily={F} fontWeight={700} fontSize={14} fill="#9AA6B5" opacity={0.4 + 0.6 * Math.abs(Math.sin(t * 2.4))}>z</text>
      <text x={72} y={12} fontFamily={F} fontWeight={700} fontSize={10} fill="#9AA6B5" opacity={0.4 + 0.6 * Math.abs(Math.sin(t * 2.4 + 1))}>z</text>
    </g>
  );
};

const Cronometro: React.FC<Props> = ({ t, color, extra }) => {
  const dur = extra?.dur ?? 1.4;
  const p = clamp(t / dur);
  const acento = col(color, TINTA);
  const circ = 2 * Math.PI * 34;
  const ang = p * 360;
  return (
    <g>
      <rect x={43} y={4} width={14} height={9} rx={3} fill={acento} />
      <rect x={47} y={11} width={6} height={8} fill={acento} />
      <line x1={74} y1={22} x2={82} y2={14} stroke={acento} strokeWidth={6} strokeLinecap="round" />
      <circle cx={50} cy={57} r={40} fill="#FFFFFF" stroke={acento} strokeWidth={6} />
      <circle cx={50} cy={57} r={34} fill="none" stroke="#E0702B" strokeOpacity={0.25} strokeWidth={9} />
      <circle cx={50} cy={57} r={34} fill="none" stroke="#E0702B" strokeWidth={9} strokeLinecap="round" strokeDasharray={`${circ * p} ${circ}`} transform="rotate(-90 50 57)" />
      <line x1={50} y1={57} x2={50 + 26 * Math.sin((ang * Math.PI) / 180)} y2={57 - 26 * Math.cos((ang * Math.PI) / 180)} stroke={TINTA} strokeWidth={5} strokeLinecap="round" />
      <circle cx={50} cy={57} r={4.5} fill={TINTA} />
    </g>
  );
};

const FlechasUD: React.FC<Props> = ({ t, color }) => {
  const acento = col(color, COL.acento);
  const sube = 7 * Math.sin(t * 5), baja = -7 * Math.sin(t * 5);
  const flecha = (x: number, up: boolean, dy: number) => (
    <g transform={`translate(${x} ${50 + dy})`}>
      <path d={up ? 'M 0 -36 L 22 -8 H 9 V 34 H -9 V -8 H -22 Z' : 'M 0 36 L 22 8 H 9 V -34 H -9 V 8 H -22 Z'} fill={acento} stroke={TINTA} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
  return <g>{flecha(26, true, sube)}{flecha(74, false, baja)}</g>;
};

const Bombilla: React.FC<Props> = ({ t, color }) => {
  const acento = col(color, COL.acento);
  const brillo = 0.75 + 0.25 * Math.sin(t * 7);
  const rayos = Array.from({ length: 8 }).map((_, i) => {
    const a = (i * 45 * Math.PI) / 180, r1 = 38, r2 = 47;
    return <line key={i} x1={50 + r1 * Math.sin(a)} y1={40 - r1 * Math.cos(a)} x2={50 + r2 * Math.sin(a)} y2={40 - r2 * Math.cos(a)} stroke={acento} strokeWidth={4.5} strokeLinecap="round" opacity={brillo} />;
  });
  return (
    <g>
      {rayos}
      <path d="M 50 14 A 22 22 0 0 1 64 54 V 66 H 36 V 54 A 22 22 0 0 1 50 14 Z" fill={acento} stroke={TINTA} strokeWidth={4} strokeLinejoin="round" />
      <rect x={36} y={66} width={28} height={7} rx={2} fill="#C9CED6" stroke={TINTA} strokeWidth={3} />
      <rect x={39} y={74} width={22} height={7} rx={3} fill="#C9CED6" stroke={TINTA} strokeWidth={3} />
      <path d="M 43 40 q 7 -10 14 0" fill="none" stroke={TINTA} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
};

const GotaIcono: React.FC<Props> = ({ color }) => (
  <g>
    <path d="M 50 8 C 58 30 78 44 78 62 A 28 28 0 0 1 22 62 C 22 44 42 30 50 8 Z" fill={col(color, '#2E7DB8')} stroke={TINTA} strokeWidth={5} strokeLinejoin="round" />
    <ellipse cx={39} cy={62} rx={5} ry={9} fill="rgba(255,255,255,0.7)" transform="rotate(14 39 62)" />
  </g>
);

const Estrella: React.FC<Props> = ({ t, color }) => {
  const pts = Array.from({ length: 16 }).map((_, i) => {
    const a = (i * 22.5 * Math.PI) / 180, r = i % 2 === 0 ? 46 : 30;
    return `${50 + r * Math.sin(a)},${50 - r * Math.cos(a)}`;
  }).join(' ');
  return (
    <g transform={`rotate(${t * 40} 50 50)`}>
      <polygon points={pts} fill={col(color, COL.acento)} stroke={TINTA} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
};

const Interrogacion: React.FC<Props> = ({ color }) => (
  <g>
    <circle cx={50} cy={50} r={44} fill={col(color, COL.acento)} stroke={TINTA} strokeWidth={5} />
    <text x={50} y={73} textAnchor="middle" fontFamily={F} fontWeight={700} fontSize={70} fill={TINTA}>?</text>
  </g>
);

// Un tilde verde que se dibuja (para listas y «hecho»).
const Tilde: React.FC<Props> = ({ t, color }) => {
  const q = salida(t / 0.35);
  const sola = color === 'blanco'; // dentro de un chip (que ya trae su círculo) solo se dibuja el tilde
  return (
    <g>
      {!sola && <circle cx={50} cy={50} r={44} fill={col(color, '#3F9B52')} stroke={TINTA} strokeWidth={5} />}
      <path d="M 26 52 L 43 69 L 76 31" fill="none" stroke="#FFFFFF" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - q} />
    </g>
  );
};

// Una flecha gruesa (apunta a la derecha; con `extra.rot` se gira) que late.
const Flecha: React.FC<Props> = ({ t, color }) => (
  <g transform={`translate(${6 * Math.sin(t * 9)} 0)`}>
    <path d="M 8 38 H 56 V 16 L 94 50 L 56 84 V 62 H 8 Z" fill={col(color, COL.acento)} stroke={TINTA} strokeWidth={5} strokeLinejoin="round" />
  </g>
);

// Una chispa de cuatro puntas que titila.
const Chispa: React.FC<Props> = ({ t, color }) => {
  const k = 0.85 + 0.15 * Math.sin(t * 12);
  return (
    <g transform={`translate(50 50) scale(${k}) rotate(${Math.sin(t * 4) * 8})`}>
      <path d="M 0 -46 C 4 -14 14 -4 46 0 C 14 4 4 14 0 46 C -4 14 -14 4 -46 0 C -14 -4 -4 -14 0 -46 Z" fill={col(color, COL.acento)} stroke={TINTA} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
};

// Un regalo con moño: la tapa salta y el moño se abre (extra.abre = segundos en que se abre; por defecto 0,4).
const Regalo: React.FC<Props> = ({ t, color, extra }) => {
  const abre = extra?.abre ?? 0.4;
  const q = rebote((t - abre) / 0.45);
  const caja = col(color, '#B23A3A');
  return (
    <g>
      <rect x={16} y={46} width={68} height={42} rx={4} fill={caja} stroke={TINTA} strokeWidth={5} />
      <rect x={44} y={46} width={12} height={42} fill="#F0B400" stroke={TINTA} strokeWidth={3} />
      <g transform={`translate(0 ${-26 * q}) rotate(${-14 * q} 50 38)`}>
        <rect x={10} y={30} width={80} height={18} rx={4} fill={caja} stroke={TINTA} strokeWidth={5} />
        <rect x={44} y={30} width={12} height={18} fill="#F0B400" stroke={TINTA} strokeWidth={3} />
        <path d={`M 50 30 C ${50 - 8 - 12 * q} ${12 - 4 * q}, ${30 - 6 * q} ${6}, ${30 - 6 * q} ${20} C ${30 - 6 * q} ${30}, 44 30, 50 30 Z`} fill="#F0B400" stroke={TINTA} strokeWidth={4} strokeLinejoin="round" />
        <path d={`M 50 30 C ${50 + 8 + 12 * q} ${12 - 4 * q}, ${70 + 6 * q} ${6}, ${70 + 6 * q} ${20} C ${70 + 6 * q} ${30}, 56 30, 50 30 Z`} fill="#F0B400" stroke={TINTA} strokeWidth={4} strokeLinejoin="round" />
      </g>
    </g>
  );
};

// Un sobre de mail (sin marca): la solapa se abre en extra.abre (0,3 por defecto).
const Mail: React.FC<Props> = ({ t, color, extra }) => {
  const q = salida((t - (extra?.abre ?? 0.3)) / 0.3);
  return (
    <g>
      <rect x={10} y={26} width={80} height={56} rx={6} fill={col(color, '#F7F0DD')} stroke={TINTA} strokeWidth={5} />
      <path d={`M 12 28 L 50 ${58 - 44 * q} L 88 28`} fill={col(color, '#F7F0DD')} stroke={TINTA} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
};
const MAPA: Record<string, React.FC<Props>> = {
  mail: Mail, reloj: Reloj, celular: Celular, cronometro: Cronometro, 'flechas-ud': FlechasUD, bombilla: Bombilla,
  gota: GotaIcono, estrella: Estrella, interrogacion: Interrogacion,
  tilde: Tilde, flecha: Flecha, chispa: Chispa, regalo: Regalo,
};

export const Iconos: React.FC<Props> = (p) => {
  const C = MAPA[p.nombre];
  if (!C) throw new Error(`Ícono desconocido: ${p.nombre} (hay: ${Object.keys(MAPA).join(', ')})`);
  return (
    <svg width={p.tam} height={p.tam} viewBox="0 0 100 100" style={{ overflow: 'visible', display: 'block' }}>
      <C {...p} />
    </svg>
  );
};
