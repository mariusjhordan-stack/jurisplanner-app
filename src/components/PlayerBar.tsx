import { useEffect, useState } from 'react';
import { LoaderCircle, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume2, X } from 'lucide-react';
import type { PlayerController } from '../hooks/usePlayer';
import { getYouTubeId } from '../utils/youtube';
import { SOUNDS } from '../utils/sounds';
import SongCover from './SongCover';
import VideoStage from './VideoStage';
import { audio } from '../utils/audio';

const REPEAT_LABELS = { todas: 'Repetir todas', una: 'Repetir esta canción', no: 'Sin repetir' };

function formatTime(seconds: number): string {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
}

export function Equalizer({ active }: { active: boolean }) {
  return <span className={`equalizer ${active ? 'is-on' : ''}`} aria-hidden="true"><i /><i /><i /><i /></span>;
}

/** El avance se lee aquí para no redibujar toda la app cuatro veces por segundo. */
function Progress() {
  const [time, setTime] = useState(audio.currentTime);
  const [duration, setDuration] = useState(audio.duration);
  useEffect(() => {
    const update = () => {
      setTime(audio.currentTime);
      setDuration(audio.duration);
    };
    const names = ['timeupdate', 'durationchange', 'seeked', 'emptied'];
    names.forEach((name) => audio.addEventListener(name, update));
    return () => names.forEach((name) => audio.removeEventListener(name, update));
  }, []);

  if (duration === Infinity) return <p className="outlook-soft flex items-center gap-2 text-xs"><i className="live-dot" /> En vivo</p>;
  const total = Number.isFinite(duration) ? duration : 0;
  return (
    <div className="flex items-center gap-2 text-xs tabular-nums">
      <span className="outlook-soft w-9 text-right">{formatTime(time)}</span>
      <input
        type="range"
        className="player-range flex-1"
        min={0}
        max={total || 1}
        step={0.5}
        value={Math.min(time, total || 0)}
        disabled={!total}
        aria-label="Avance de la canción"
        aria-valuetext={`${formatTime(time)} de ${formatTime(total)}`}
        style={{ '--fill': `${total ? (time / total) * 100 : 0}%` } as React.CSSProperties}
        onChange={(event) => { audio.currentTime = Number(event.currentTarget.value); }}
      />
      <span className="outlook-soft w-9">{formatTime(total)}</span>
    </div>
  );
}

export default function PlayerBar({ player, onOpen }: { player: PlayerController; onOpen: () => void }) {
  const { current, playing, loading, error } = player;
  if (!current) return null;
  const isSound = current.url.startsWith('sonido:');
  const RepeatIcon = player.repeat === 'una' ? Repeat1 : Repeat;
  const videoId = player.videoOn ? getYouTubeId(current.url) : null;
  return (
    <>
    {videoId && <VideoStage videoId={videoId} video={player.video} />}
    <aside className="player-bar night-panel" aria-label="Reproductor">
      <button type="button" className="player-title" onClick={onOpen} aria-label={`${current.titulo}. Abrir tu música`}>
        <span className="player-art"><SongCover song={current} /><Equalizer active={playing} /></span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{current.titulo}</span>
          <span className="outlook-soft block truncate text-xs">{current.artista}</span>
        </span>
      </button>
      <div className="player-progress">
        {error ? <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><p role="status" className="min-w-0 flex-1 basis-40 text-xs leading-snug">{error}</p>{!loading && !isSound && !player.videoOn && <button type="button" className="player-rescue" onClick={() => player.play(SOUNDS[0])}>Poner lluvia</button>}</div> : isSound ? <p className="outlook-soft text-xs">Suena sin parar, también sin conexión</p> : getYouTubeId(current.url) ? <p className="outlook-soft text-xs">Suena desde YouTube</p> : <Progress key={current.id} />}
      </div>
      <div className="player-controls">
        {player.hasMany && <button type="button" className="dock-button player-extra" aria-pressed={player.shuffle} aria-label="Orden al azar" onClick={player.toggleShuffle}><Shuffle size={16} aria-hidden="true" /></button>}
        {player.hasMany && <button type="button" className="dock-button" onClick={player.previous} aria-label="Canción anterior"><SkipBack size={17} aria-hidden="true" /></button>}
        <button type="button" className="dock-button is-main" onClick={player.toggle} aria-label={playing ? 'Pausar' : 'Reproducir'}>
          {loading ? <LoaderCircle size={19} className="animate-spin" aria-hidden="true" /> : playing ? <Pause size={19} aria-hidden="true" /> : <Play size={19} aria-hidden="true" />}
        </button>
        {player.hasMany && <button type="button" className="dock-button" onClick={player.next} aria-label="Canción siguiente"><SkipForward size={17} aria-hidden="true" /></button>}
        {!isSound && <button type="button" className="dock-button player-extra" aria-pressed={player.repeat !== 'no'} aria-label={REPEAT_LABELS[player.repeat]} title={REPEAT_LABELS[player.repeat]} onClick={player.cycleRepeat}><RepeatIcon size={16} aria-hidden="true" /></button>}
        <label className="player-volume"><Volume2 size={16} aria-hidden="true" />
          <input type="range" className="player-range w-20" min={0} max={1} step={0.05} value={player.volume} aria-label="Volumen" style={{ '--fill': `${player.volume * 100}%` } as React.CSSProperties} onChange={(event) => player.setVolume(Number(event.currentTarget.value))} />
        </label>
        <button type="button" className="dock-button" onClick={player.close} aria-label="Cerrar reproductor"><X size={17} aria-hidden="true" /></button>
      </div>
    </aside>
    </>
  );
}
