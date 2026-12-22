import type { Song } from '../types';

export const SOUND_KINDS = ['lluvia', 'olas', 'fogata', 'viento'] as const;
export type SoundKind = (typeof SOUND_KINDS)[number];

const DETAILS: Record<SoundKind, [title: string, note: string]> = {
  lluvia: ['Lluvia', 'Constante, para tapar el ruido'],
  olas: ['Olas', 'Van y vienen despacio'],
  fogata: ['Fogata', 'Crepita bajito'],
  viento: ['Viento', 'Grave y parejo'],
};

/** Sonidos hechos por la propia app: funcionan sin conexión y no se cortan. */
export const SOUNDS: Song[] = SOUND_KINDS.map((kind, index) => ({
  id: -(index + 1), titulo: DETAILS[kind][0], artista: 'Sonido de fondo', momento: 'concentrarse', nota_personal: DETAILS[kind][1], url: `sonido:${kind}`, favorita: false,
}));

const RATE = 22_050;
const SECONDS = 48;
const OVERLAP = RATE * 2;

function synthesize(kind: SoundKind): Float32Array {
  const length = RATE * SECONDS + OVERLAP;
  const samples = new Float32Array(length);
  let low = 0;
  let lower = 0;
  let crackle = 0;
  for (let index = 0; index < length; index += 1) {
    const white = Math.random() * 2 - 1;
    const second = index / RATE;
    low += 0.02 * (white - low);
    lower += 0.004 * (white - lower);
    if (kind === 'lluvia') {
      if (Math.random() < 0.0009) crackle = 0.5 * Math.random();
      crackle *= 0.985;
      samples[index] = white * 0.09 + low * 1.1 + crackle * white * 0.5;
    } else if (kind === 'olas') {
      const swell = 0.22 + 0.78 * ((1 + Math.sin((second * 2 * Math.PI) / 9.6)) / 2) ** 2;
      samples[index] = (white * 0.06 + low * 2.4) * swell;
    } else if (kind === 'fogata') {
      if (Math.random() < 0.00035) crackle = 0.3 + 0.7 * Math.random();
      crackle *= 0.975;
      samples[index] = lower * 5 + crackle * white * 0.6;
    } else {
      const gust = 0.6 + 0.25 * Math.sin((second * 2 * Math.PI) / 16) + 0.15 * Math.sin((second * 2 * Math.PI) / 6);
      samples[index] = (low * 1.8 + lower * 3) * gust;
    }
  }
  // El final se funde con el comienzo para que la repetición no se note.
  const loop = samples.slice(0, length - OVERLAP);
  for (let index = 0; index < OVERLAP; index += 1) {
    const mix = index / OVERLAP;
    loop[index] = samples[index] * Math.sqrt(mix) + samples[length - OVERLAP + index] * Math.sqrt(1 - mix);
  }
  return loop;
}

export function createSound(kind: SoundKind): Blob {
  const samples = synthesize(kind);
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (offset: number, value: string) => [...value].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, index) => view.setInt16(44 + index * 2, Math.max(-1, Math.min(1, sample)) * 32_767, true));
  return new Blob([view], { type: 'audio/wav' });
}
