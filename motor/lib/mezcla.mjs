// La mezcla y los archivos finales: voz a −14 LUFS con el pico por debajo de −1 dBTP también después de comprimir el audio; música (si hay) que baja sola cuando se habla;
// 9:16 de 1080×1920 y 4:5 de 1080×1350. El 4:5 es el recorte del 9:16 entre y = 190 e y = 1540: entra todo porque lo importante vive en la zona segura (230 a 1500).
import fs from 'node:fs';
import path from 'node:path';
import { FPS, correr } from './comun.mjs';

const FF = ['-y', '-hide_banner', '-loglevel', 'error'];
export const medir = (a) => {
  const s = correr('ffmpeg', ['-hide_banner', '-nostats', '-i', a, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr, r = s.slice(s.lastIndexOf('Summary:'));
  return { lufs: Number(/I:\s+(-?[\d.]+) LUFS/.exec(r)[1]), pico: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(r)[1]) };
};

export function mezclar({ voz, dur, trabajo, musica }) {
  const crudo = path.join(trabajo, 'mezcla-cruda.wav'), final = path.join(trabajo, 'mezcla.wav'), prueba = path.join(trabajo, 'prueba.m4a'), v = `[0:a]aresample=48000,apad=whole_dur=${dur},atrim=0:${dur}`;
  if (musica) {
    correr('ffmpeg', [...FF, '-i', voz, '-stream_loop', '-1', '-i', musica.archivo, '-filter_complex',
      `${v},asplit=2[v][vs];[1:a]aresample=48000,atrim=0:${dur},asetpts=PTS-STARTPTS,loudnorm=I=${musica.lufs}:TP=-3,aresample=48000,afade=t=in:d=0.6,afade=t=out:st=${(dur - 1).toFixed(2)}:d=1[m];[m][vs]sidechaincompress=threshold=0.04:ratio=3:attack=30:release=350[md];[v][md]amix=inputs=2:duration=first:normalize=0[x]`,
      '-map', '[x]', '-ar', '48000', '-ac', '2', crudo]);
  } else correr('ffmpeg', [...FF, '-i', voz, '-filter_complex', `${v}[x]`, '-map', '[x]', '-ar', '48000', '-ac', '2', crudo]);
  let ganancia = -14 - medir(crudo).lufs, limite = 0.84;
  for (let vuelta = 0; vuelta < 6; vuelta++) {
    for (let k = 0; k < 4; k++) {
      correr('ffmpeg', [...FF, '-i', crudo, '-af', `volume=${ganancia.toFixed(2)}dB,alimiter=limit=${limite.toFixed(4)}:level=false`, '-ar', '48000', final]);
      const { lufs } = medir(final);
      if (Math.abs(lufs + 14) < 0.2) break;
      ganancia += -14 - lufs;
    }
    correr('ffmpeg', [...FF, '-i', final, '-c:a', 'aac', '-b:a', '192k', prueba]);
    const { pico } = medir(prueba);
    if (pico <= -1.3) break;
    limite *= 10 ** ((-1.45 - pico) / 20);
  }
  fs.rmSync(prueba, { force: true });
  return final;
}

export function codificar({ video, mezcla, dur, salida, nombre }) {
  fs.mkdirSync(salida, { recursive: true });
  return [['9x16', ''], ['4x5', 'crop=1080:1350:0:190,']].map(([formato, recorte]) => {
    const a = path.join(salida, `${nombre}-${formato}.mp4`);
    correr('ffmpeg', [...FF, '-i', video, '-i', mezcla, '-map', '0:v', '-map', '1:a', '-vf', `${recorte}scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709`,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', String(FPS),
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-frames:v', String(Math.round(dur * FPS)), '-movflags', '+faststart', a]);
    return a;
  });
}
