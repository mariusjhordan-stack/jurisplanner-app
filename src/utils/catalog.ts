import type { Song } from '../types';

const API = 'https://api.audius.co/v1';
const APP = 'app_name=Lunario';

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

/** Lo ya consultado en esta visita no se vuelve a pedir. */
const answers = new Map<string, Song[]>();

async function request(path: string, signal: AbortSignal, varied = false): Promise<Song[]> {
  const known = answers.get(path);
  if (known) return known;
  let response: Response;
  for (let attempt = 1; ; attempt += 1) {
    response = await fetch(`${API}${path}&${APP}`, { signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]) });
    // 429: demasiadas personas consultan desde la misma red. Se espera un poco y se insiste.
    if (response.ok || attempt === 3 || (response.status !== 429 && response.status < 500)) break;
    await new Promise((resolve) => { window.setTimeout(resolve, 1200 * attempt); });
    signal.throwIfAborted();
  }
  if (!response.ok) throw new Error(`El catálogo respondió ${response.status}`);
  const body = await response.json() as { data?: unknown };
  const perArtist = new Map<string, number>();
  const songs = (Array.isArray(body.data) ? body.data as Track[] : []).flatMap(toSong).filter((song) => {
    // Un mismo artista no llena toda la lista.
    const count = (perArtist.get(song.artista) ?? 0) + 1;
    perArtist.set(song.artista, count);
    return !varied || count <= 3;
  }).slice(0, 18);
  answers.set(path, songs);
  return songs;
}

/** Canciones completas de artistas que publican en Audius, un catálogo abierto. */
export const searchSongs = (text: string, signal: AbortSignal) => request(`/tracks/search?query=${encodeURIComponent(text)}`, signal);
export const getPopular = (genre: string, signal: AbortSignal) => request(`/tracks/trending?time=month&genre=${encodeURIComponent(genre)}`, signal, true);
