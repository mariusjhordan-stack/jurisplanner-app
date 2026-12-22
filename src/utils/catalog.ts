import type { Song } from '../types';

const API = 'https://api.audius.co/v1';
const APP = 'app_name=JurisPlanner';

export const GENRES = [['Lo-Fi', 'Lofi'], ['Classical', 'Clásica'], ['Jazz', 'Jazz'], ['Ambient', 'Ambiental'], ['Acoustic', 'Acústica'], ['Latin', 'Latina'], ['Pop', 'Pop'], ['Rock', 'Rock'], ['Electronic', 'Electrónica'], ['Hip-Hop/Rap', 'Hip hop']] as const;

interface Track {
  track_id?: number; id?: string; title?: string; permalink?: string; is_streamable?: boolean; is_stream_gated?: boolean;
  access?: { stream?: boolean }; user?: { name?: string }; artwork?: Record<string, unknown> | null;
}

function toSong(track: Track): Song[] {
  if (!track.track_id || !track.id || !track.title || track.is_streamable === false || track.is_stream_gated || track.access?.stream === false) return [];
  const cover = track.artwork?.['480x480'];
  return [{
    id: track.track_id,
    titulo: track.title.slice(0, 160),
    artista: (track.user?.name ?? '').slice(0, 160),
    momento: 'estudiar',
    nota_personal: '',
    url: `${API}/tracks/${encodeURIComponent(track.id)}/stream?${APP}`,
    favorita: false,
    ...(typeof cover === 'string' && cover.startsWith('https://') ? { portada: cover } : {}),
    ...(track.permalink ? { pagina: `https://audius.co${track.permalink}` } : {}),
  }];
}

async function request(path: string, signal: AbortSignal, varied = false): Promise<Song[]> {
  const response = await fetch(`${API}${path}&${APP}`, { signal });
  if (!response.ok) throw new Error(`El catálogo respondió ${response.status}`);
  const body = await response.json() as { data?: unknown };
  const perArtist = new Map<string, number>();
  return (Array.isArray(body.data) ? body.data as Track[] : []).flatMap(toSong).filter((song) => {
    // Un mismo artista no llena toda la lista.
    const count = (perArtist.get(song.artista) ?? 0) + 1;
    perArtist.set(song.artista, count);
    return !varied || count <= 3;
  }).slice(0, 18);
}

/** Canciones completas de artistas que publican en Audius, un catálogo abierto. */
export const searchSongs = (text: string, signal: AbortSignal) => request(`/tracks/search?query=${encodeURIComponent(text)}`, signal);
export const getPopular = (genre: string, signal: AbortSignal) => request(`/tracks/trending?time=month&genre=${encodeURIComponent(genre)}`, signal, true);
