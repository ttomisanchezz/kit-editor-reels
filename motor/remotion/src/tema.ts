// Colores y utilidades de animación. Todo es función pura del tiempo (nada de Math.random ni Date): el render sale siempre igual.
// Los colores de la marca salen de config/ebook.json (color, color_fondo, color_boton) y pisan los de acá.
export const COL: Record<string, string> = {
  acento: '#F2C230', fondo: '#20262D', boton: '#B23A3A', tinta: '#1E1A16', crema: '#F7F0DD', blanco: '#FFFFFF', negro: '#111418',
  rojo: '#B23A3A', verde: '#2F6B3A', azul: '#2D5382', celeste: '#7FB2E5', gris: '#8A9099', okFondo: '#DCEFD9',
};
export const aplicarMarca = (m: any) => {
  if (m?.color) COL.acento = m.color;
  if (m?.color_fondo) COL.fondo = m.color_fondo;
  if (m?.color_boton) COL.boton = m.color_boton;
};
export const col = (n: string | undefined, def: string) => (n ? COL[n] ?? n : def);
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const salida = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const suave = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const rebote = (x: number) => { const t = clamp(x), c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const mod = (a: number, n: number) => ((a % n) + n) % n;
// Qué tan claro es un color #RRGGBB (0 oscuro, 1 claro): decide si el texto de encima va blanco o en tinta.
export const luz = (hex: string) => { const h = hex.replace('#', ''); return (0.299 * parseInt(h.slice(0, 2), 16) + 0.587 * parseInt(h.slice(2, 4), 16) + 0.114 * parseInt(h.slice(4, 6), 16)) / 255; };
export const sobre = (hex: string) => (luz(hex) > 0.55 ? COL.tinta : '#FFFFFF');
export const conAlfa = (hex: string, a: number) => `${hex}${Math.round(clamp(a) * 255).toString(16).padStart(2, '0')}`;
