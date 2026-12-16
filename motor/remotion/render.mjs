// Render con Remotion (lo llama motor/hacer.mjs).  node render.mjs <props.json> <public> <salida.mp4> <zona.json>      ·  el video mudo entero
//                                                  node render.mjs <props.json> <public> <carpeta> --cuadros 0,45,90      ·  cuadros sueltos para mirar
import { bundle } from '@remotion/bundler';
import { ensureBrowser, renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [propsArch, publicDir, salida, ...resto] = process.argv.slice(2), aca = path.dirname(fileURLToPath(import.meta.url));
const inputProps = { ...JSON.parse(fs.readFileSync(propsArch, 'utf8')), controlar: resto[0] !== '--cuadros' }, outDir = path.join(path.dirname(propsArch), 'bundle');
fs.rmSync(outDir, { recursive: true, force: true });
await ensureBrowser();
const serveUrl = await bundle({ entryPoint: path.join(aca, 'src', 'index.ts'), outDir, publicDir, enableCaching: false });
const op = { timeoutInMilliseconds: 240000, chromiumOptions: { gl: 'angle' }, logLevel: 'error' };
const composition = await selectComposition({ serveUrl, id: 'Reel', inputProps, ...op });
try {
  if (resto[0] === '--cuadros') {
    fs.mkdirSync(salida, { recursive: true });
    for (const f of resto[1].split(',').map(Number)) await renderStill({ serveUrl, composition, inputProps, frame: Math.min(f, composition.durationInFrames - 1), output: path.join(salida, `cuadro-${(f / 30).toFixed(2)}s.png`), ...op });
  } else {
    const zona = new Map();
    let ult = -1;
    await renderMedia({
      serveUrl, composition, inputProps, codec: 'h264', outputLocation: salida, crf: 16, muted: true, ...op,
      onBrowserLog: ({ text }) => { if (text.startsWith('ZONA ')) { const z = JSON.parse(text.slice(5)); zona.set(z.f, z.e); } },
      onProgress: ({ progress }) => { const p = Math.floor(progress * 4); if (p !== ult) { ult = p; console.log(`   render ${p * 25}%`); } },
    });
    fs.writeFileSync(resto[0], JSON.stringify([...zona].sort((a, b) => a[0] - b[0])));
  }
} finally { fs.rmSync(outDir, { recursive: true, force: true }); }
