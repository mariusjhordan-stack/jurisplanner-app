import { useEffect, useRef } from 'react';
import type { PlayerController } from '../hooks/usePlayer';
import { loadYouTube, type VideoPlayer } from '../utils/youtube';

/** Reproductor oficial de YouTube. Sus normas piden que el video se vea entero y sin nada encima. */
export default function VideoStage({ videoId, video }: { videoId: string; video: PlayerController['video'] }) {
  const holder = useRef<HTMLDivElement>(null);
  const handlers = useRef(video);
  useEffect(() => { handlers.current = video; }, [video]);

  useEffect(() => {
    let active = true;
    let player: VideoPlayer | undefined;
    const node = document.createElement('div');
    holder.current?.append(node);
    loadYouTube().then((youtube) => {
      if (!active) return;
      player = new youtube.Player(node, {
        videoId, width: '100%', height: '100%',
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: window.location.origin },
        events: {
          onReady: ({ target }) => { if (active) handlers.current.ready(target); },
          onStateChange: ({ data }) => { if (active) handlers.current.change(data); },
          onAutoplayBlocked: () => { if (active) handlers.current.blocked(); },
          onError: ({ data }) => { if (active) handlers.current.fail(data); },
        },
      });
    }).catch(() => { if (active) handlers.current.fail(0); });
    const box = holder.current;
    return () => {
      active = false;
      handlers.current.gone();
      player?.destroy();
      box?.replaceChildren();
    };
  }, [videoId]);

  return <div ref={holder} className="player-video" />;
}
