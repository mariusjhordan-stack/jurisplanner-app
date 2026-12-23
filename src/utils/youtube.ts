/** Lo mínimo del reproductor oficial de YouTube que usa la app. */
export interface VideoPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  destroy: () => void;
}
interface YouTubeApi {
  Player: new (node: HTMLElement, options: {
    videoId: string; width: string; height: string; playerVars: Record<string, string | number>;
    events: { onReady: (event: { target: VideoPlayer }) => void; onStateChange: (event: { data: number }) => void; onError: (event: { data: number }) => void; onAutoplayBlocked: () => void };
  }) => VideoPlayer;
}
declare global {
  interface Window { YT?: YouTubeApi; onYouTubeIframeAPIReady?: () => void }
}

export function getYouTubeId(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  const [, first = '', second = ''] = url.pathname.split('/');
  const id = host === 'youtu.be' ? first
    : host === 'youtube.com' || host === 'youtube-nocookie.com' ? (['embed', 'shorts', 'live'].includes(first) ? second : url.searchParams.get('v'))
      : null;
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

let api: Promise<YouTubeApi> | null = null;
export function loadYouTube(): Promise<YouTubeApi> {
  api ??= new Promise<YouTubeApi>((resolve, reject) => {
    if (window.YT?.Player) { resolve(window.YT); return; }
    window.onYouTubeIframeAPIReady = () => { if (window.YT) resolve(window.YT); };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    const fail = () => { script.remove(); api = null; reject(new Error('YouTube no respondió')); };
    script.onerror = fail;
    // Algunas redes no rechazan la conexión: la dejan esperando.
    window.setTimeout(() => { if (!window.YT?.Player) fail(); }, 12_000);
    document.head.append(script);
  });
  return api;
}

/** Nombre y canal del video, para no tener que escribirlos. */
export async function getVideoDetails(url: string): Promise<{ titulo: string; artista: string } | null> {
  const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`);
  if (!response.ok) return null;
  const data = await response.json() as { title?: unknown; author_name?: unknown };
  return { titulo: String(data.title ?? '').slice(0, 160), artista: String(data.author_name ?? '').replace(/ - Topic$/, '').slice(0, 160) };
}
