// HACE EL REEL. No gasta nada: usa la voz que ya está (o la simulada, con --prueba).
//   node motor/hacer.mjs <reel> --prueba             voz simulada + render + controles
//   node motor/hacer.mjs <reel>                      con la voz real
//   … --plan                                         solo los tiempos y los avisos (segundos)
//   … --cuadros 0,1.5,3                              solo esos segundos, como imágenes (para mirar antes de renderizar todo)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { FPS, RAIZ, cargarReel, correr, python } from './lib/comun.mjs';
import { codificar, medir, mezclar } from './lib/mezcla.mjs';
import { simular } from '../voz/simulada.mjs';
import { armar } from './plan.mjs';

const args = process.argv.slice(2), prueba = args.includes('--prueba'), iC = args.indexOf('--cuadros'), nombre = args[0], rel = (x) => path.relative(RAIZ, x);
try {
  if (!nombre || nombre.startsWith('--')) throw new Error('falta el nombre del reel');
  const R = cargarReel(nombre, prueba), t0 = Date.now();
  if (prueba) simular(R);
  const plan = armar(R);
  console.log(plan.resumen);
  for (const a of plan.avisos) console.log('AVISO', a);
  for (const m of plan.malos) console.log('MAL  ', m);
  const propsArch = path.join(R.trabajo, 'props.json'), publico = path.join(R.trabajo, 'public');
  fs.writeFileSync(propsArch, JSON.stringify(plan.props, null, 1));
  if (args.includes('--plan')) { for (const e of plan.props.escenas) console.log(`  ${e.desde.toFixed(2).padStart(6)} → ${e.hasta.toFixed(2).padStart(6)}  ${e.tipo === 'cierre' ? 'cierre' : `${e.fondo.k}${e.ia ? ' (IA)' : ''} · ${e.capas.map((c) => c.k).join(', ')}`}`); process.exit(plan.malos.length ? 1 : 0); }
  if (plan.malos.length) throw new Error('arreglá lo que dice MAL y volvé a correrlo (no se renderizó nada)');

  // lo que Remotion necesita: fuentes, las páginas que se usan y los clips
  fs.rmSync(publico, { recursive: true, force: true });
  fs.cpSync(path.join(RAIZ, 'motor/fuentes'), path.join(publico, 'fuentes'), { recursive: true });
  fs.mkdirSync(path.join(publico, 'img')); fs.mkdirSync(path.join(publico, 'medios'));
  for (const p of Object.keys(plan.props.imagenes)) fs.copyFileSync(path.join(R.paginas, p), path.join(publico, 'img', p));
  for (const [n, a] of plan.medios) fs.copyFileSync(a, path.join(publico, 'medios', n));
  const render = (...x) => { const r = spawnSync(process.execPath, [path.join(RAIZ, 'motor/remotion/render.mjs'), propsArch, publico, ...x], { cwd: RAIZ, stdio: 'inherit' }); if (r.status) throw new Error('el render falló (mirá el error de arriba)'); };
  if (iC >= 0) {
    const carpeta = path.join(R.trabajo, 'cuadros');
    fs.rmSync(carpeta, { recursive: true, force: true });
    render(carpeta, '--cuadros', args[iC + 1].split(',').map((s) => Math.round(Number(s) * FPS)).join(','));
    console.log(`CUADROS en ${rel(carpeta)}`);
    process.exit(0);
  }
  const video = path.join(R.trabajo, 'mudo.mp4');
  render(video, path.join(R.trabajo, 'zona.json'));
  let musica = null;
  const m = R.reel.musica === false ? null : R.reel.musica ?? R.libro.musica;
  if (m) { const a = path.join(RAIZ, m); if (fs.existsSync(a)) musica = { archivo: a, lufs: R.libro.musica_lufs ?? -31 }; else console.log(`AVISO no está la música «${m}»: va solo con voz`); }
  const mezcla = mezclar({ voz: plan.voz, dur: plan.duracion, trabajo: R.trabajo, musica });
  const archivos = codificar({ video, mezcla, dur: plan.duracion, salida: R.salida, nombre: `${R.id}${prueba ? '-PRUEBA' : ''}` });
  fs.rmSync(publico, { recursive: true, force: true });
  fs.writeFileSync(path.join(R.trabajo, 'resumen.json'), JSON.stringify({ id: R.id, duracion: plan.duracion, simulada: plan.simulada, usaIA: plan.usaIA, idioma: R.libro.idioma ?? 'es', voz: R.reel.voz, archivos: archivos.map(rel), audio: medir(archivos[0]) }, null, 1));
  console.log(`VIDEOS (${((Date.now() - t0) / 60000).toFixed(1)} min):\n  ${archivos.map(rel).join('\n  ')}`);
  const c = spawnSync(python(), [path.join(RAIZ, 'controles/revisar.py'), R.dir, ...(prueba ? ['--prueba'] : [])], { stdio: 'inherit' });
  process.exit(c.status ?? 1);
} catch (e) { console.log('ERROR', e.message); process.exit(1); }
