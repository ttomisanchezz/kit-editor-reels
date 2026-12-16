import React from 'react';
import { Composition } from 'remotion';
import { Reel } from './Reel';

const VACIO = { duracion: 1, palabras: [], frases: [], escenas: [], fx: [], marca: {}, imagenes: {} };
export const Root: React.FC = () => (
  <Composition id="Reel" component={Reel as any} width={1080} height={1920} fps={30} durationInFrames={30} defaultProps={VACIO as any}
    calculateMetadata={({ props }: any) => ({ durationInFrames: Math.max(1, Math.round(props.duracion * 30)) })} />
);
