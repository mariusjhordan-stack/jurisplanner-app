import type { Song } from '../types';
import { readAudio } from './audioStore';
import { getYouTubeId } from './youtube';
import { createSound, SOUND_KINDS } from './sounds';

const FILE_PREFIX = 'archivo:';
const SOUND_PREFIX = 'sonido:';
const VIDEO_HOSTS = ['youtu.be', 'youtube.com', 'youtube-nocookie.com', 'spotify.com'];

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

export type SongKind = 'archivo' | 'sonido' | 'audio' | 'video' | 'externa';

/** «video» suena aquí con el reproductor de YouTube. «externa» solo se puede abrir en su propia página. */
export function getSongKind(song: Song): SongKind {
  if (song.url.startsWith(FILE_PREFIX)) return 'archivo';
  if (song.url.startsWith(SOUND_PREFIX)) return 'sonido';
  if (getYouTubeId(song.url)) return 'video';
  const url = parseUrl(song.url);
  if (url?.protocol !== 'https:' || VIDEO_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))) return 'externa';
  return 'audio';
}

export const isPlayable = (song: Song) => getSongKind(song) !== 'externa';
export const createFileUrl = (id: string) => `${FILE_PREFIX}${id}`;

export function getFileId(song: Song): string | null {
  return song.url.startsWith(FILE_PREFIX) ? song.url.slice(FILE_PREFIX.length) : null;
}

export function isWebLink(value: string): boolean {
  return parseUrl(value)?.protocol === 'https:';
}

export function getSongLink(song: Song): string {
  return isWebLink(song.url) ? song.url : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${song.titulo} ${song.artista}`)}`;
}

/** Audio listo para sonar, o null si el archivo no está en este dispositivo. */
export async function getSongAudio(song: Song): Promise<Blob | string | null> {
  const kind = getSongKind(song);
  if (kind === 'archivo') return (await readAudio(getFileId(song) ?? '')) ?? null;
  if (kind === 'sonido') {
    const sound = SOUND_KINDS.find((item) => song.url === `${SOUND_PREFIX}${item}`);
    return sound ? createSound(sound) : null;
  }
  return kind === 'audio' ? song.url : null;
}

/** «Artista - Canción.mp3» → artista y canción. */
export function readFileName(name: string): { titulo: string; artista: string } {
  const clean = name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').replace(/^\d{1,3}[.\s-]+(?=\D)/, '').trim();
  const [first, ...rest] = clean.split(/\s+[-–—]\s+/);
  return rest.length ? { titulo: rest.join(' - '), artista: first } : { titulo: clean || 'Sin título', artista: '' };
}

export function isAudioFile(file: File): boolean {
  return file.type.startsWith('audio/') || /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|weba)$/i.test(file.name);
}
