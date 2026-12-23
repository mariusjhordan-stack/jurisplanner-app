import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Song } from '../types';
import { audio } from '../utils/audio';
import type { VideoPlayer } from '../utils/youtube';
import { getSongAudio, getSongKind, isPlayable } from '../utils/songs';
import { SOUNDS } from '../utils/sounds';

const MEMORY_KEY = 'jurisplanner-player';
const MAX_RECONNECTS = 6;
/** Una canción que no llega a empezar se reintenta: el catálogo rechaza a ratos las redes compartidas. */
const MAX_FIRST_TRIES = 2;
const MAX_SKIPS = 4;
const PATIENCE = 14_000;

export type RepeatMode = 'todas' | 'una' | 'no';
interface Memory { lastId: number | null; volume: number; shuffle: boolean; repeat: RepeatMode }

function readMemory(): Memory {
  let saved: Partial<Memory> = {};
  try {
    saved = (JSON.parse(localStorage.getItem(MEMORY_KEY) ?? '{}') ?? {}) as Partial<Memory>;
  } catch {
    // Sin preferencias guardadas se usan las de siempre.
  }
  return {
    lastId: typeof saved.lastId === 'number' ? saved.lastId : null,
    volume: typeof saved.volume === 'number' && saved.volume >= 0.05 && saved.volume <= 1 ? saved.volume : 0.8,
    shuffle: saved.shuffle === true,
    repeat: saved.repeat === 'una' || saved.repeat === 'no' ? saved.repeat : 'todas',
  };
}

/** Reproductor propio: una cola que sigue sonando al cambiar de sección o apagar la pantalla. */
export default function usePlayer() {
  const { state, appReady } = useApp();
  const [memory, setMemory] = useState(readMemory);
  const [currentId, setCurrentId] = useState(memory.lastId);
  /** Lo que se escucha sin guardar: una emisora o los resultados del catálogo. */
  const [preview, setPreview] = useState<Song[]>([]);
  /** El video se monta solo cuando la persona toca reproducir. */
  const [videoOn, setVideoOn] = useState(false);
  const videoPlayer = useRef<VideoPlayer | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const objectUrl = useRef('');
  const loadedKey = useRef('');
  const attempt = useRef(0);
  const reconnects = useRef(0);
  const failures = useRef(0);
  const reconnectTimer = useRef<number | undefined>(undefined);
  const watchdog = useRef<number | undefined>(undefined);
  const onFailure = useRef(() => {});
  /** Si el audio no llega a tiempo cuenta como fallo, en vez de cargar para siempre. */
  const watch = useCallback(() => {
    window.clearTimeout(watchdog.current);
    watchdog.current = window.setTimeout(() => onFailure.current(), PATIENCE);
  }, []);

  const songs = state.songs;
  const library = useMemo(() => songs.filter(isPlayable), [songs]);
  const queue = useMemo(() => (preview.some((song) => song.id === currentId) ? preview : library), [currentId, library, preview]);
  const current = useMemo(
    () => [...library, ...SOUNDS, ...preview].find((song) => song.id === currentId) ?? null,
    [currentId, library, preview],
  );

  const play = useCallback(async (song: Song, retrying = false) => {
    const turn = ++attempt.current;
    window.clearTimeout(reconnectTimer.current);
    window.clearTimeout(watchdog.current);
    if (!retrying) reconnects.current = 0;
    setError('');
    setLoading(true);
    setCurrentId(song.id);
    setPreview((value) => (value.some((item) => item.id === song.id) ? value : []));
    setMemory((value) => ({ ...value, lastId: song.id }));
    audio.pause();
    const isVideo = getSongKind(song) === 'video';
    setVideoOn(isVideo);
    if (isVideo) {
      audio.removeAttribute('src');
      loadedKey.current = '';
      // Si ya está montado es el mismo video: basta con seguir.
      videoPlayer.current?.playVideo();
      return;
    }
    try {
      const source = await getSongAudio(song);
      if (turn !== attempt.current) return;
      if (!source) {
        loadedKey.current = '';
        setLoading(false);
        setError('El archivo no está en este dispositivo. Edita la canción para volver a elegirlo.');
        return;
      }
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = typeof source === 'string' ? '' : URL.createObjectURL(source);
      audio.src = typeof source === 'string' ? source : objectUrl.current;
      audio.loop = song.url.startsWith('sonido:');
      loadedKey.current = `${song.id}|${song.url}`;
      if (typeof source === 'string') watch();
      await audio.play();
    } catch (reason) {
      if (turn !== attempt.current) return;
      // Los fallos de carga llegan también por el evento «error», que decide si reconectar.
      if (reason instanceof DOMException && reason.name === 'NotAllowedError') {
        window.clearTimeout(watchdog.current);
        setLoading(false);
        setError('Toca reproducir para empezar.');
      } else if (!audio.error && !(reason instanceof DOMException && reason.name === 'AbortError')) {
        setLoading(false);
        setError('No se pudo abrir esta canción.');
      }
    }
  }, [watch]);

  const step = useCallback((offset: number) => {
    if (!queue.length) return;
    const index = queue.findIndex((song) => song.id === currentId);
    let target = index < 0 ? 0 : (index + offset + queue.length) % queue.length;
    if (memory.shuffle && queue.length > 1) {
      do target = Math.floor(Math.random() * queue.length); while (target === index);
    }
    void play(queue[target]);
  }, [currentId, memory.shuffle, play, queue]);

  const toggle = useCallback(() => {
    if (!current) return;
    if (videoOn && videoPlayer.current) {
      if (playing) videoPlayer.current.pauseVideo();
      else videoPlayer.current.playVideo();
      return;
    }
    if (!audio.paused || loading) {
      attempt.current += 1;
      window.clearTimeout(reconnectTimer.current);
      window.clearTimeout(watchdog.current);
      audio.pause();
      setLoading(false);
    } else if (loadedKey.current === `${current.id}|${current.url}` && !audio.error && (Number.isFinite(audio.duration) || !current.url.startsWith('https:'))) {
      void audio.play().catch(() => setError('No se pudo seguir. Vuelve a tocar reproducir.'));
    } else {
      // Una radio en pausa se abre de nuevo para escuchar el directo y no lo que quedó guardado.
      void play(current);
    }
  }, [current, loading, play, playing, videoOn]);

  const close = useCallback(() => {
    attempt.current += 1;
    window.clearTimeout(reconnectTimer.current);
    window.clearTimeout(watchdog.current);
    audio.pause();
    audio.removeAttribute('src');
    loadedKey.current = '';
    setCurrentId(null);
    setVideoOn(false);
    setPreview([]);
    setPlaying(false);
    setLoading(false);
    setError('');
    setMemory((value) => ({ ...value, lastId: null }));
  }, []);

  // Si se borra la canción que suena, se apaga.
  useEffect(() => {
    if (appReady && !current && !audio.paused) audio.pause();
  }, [appReady, current]);

  useEffect(() => () => {
    audio.pause();
    window.clearTimeout(reconnectTimer.current);
    window.clearTimeout(watchdog.current);
  }, []);

  useEffect(() => {
    audio.volume = memory.volume;
    videoPlayer.current?.setVolume(memory.volume * 100);
    try {
      localStorage.setItem(MEMORY_KEY, JSON.stringify(memory));
    } catch {
      // El volumen y el orden no son imprescindibles.
    }
  }, [memory]);

  const finish = useCallback(() => {
    const isLast = queue.at(-1)?.id === currentId;
    if (memory.repeat === 'una' || (memory.repeat === 'todas' && queue.length === 1)) {
      if (videoPlayer.current) {
        videoPlayer.current.seekTo(0, true);
        videoPlayer.current.playVideo();
      } else {
        audio.currentTime = 0;
        void audio.play();
      }
    } else if (memory.repeat === 'todas' || memory.shuffle || !isLast) step(1);
  }, [currentId, memory.repeat, memory.shuffle, queue, step]);

  const fail = useCallback(() => {
    if (!current || !audio.getAttribute('src')) return;
    window.clearTimeout(watchdog.current);
    setPlaying(false);
    const isLink = current.url.startsWith('https:');
    const started = audio.currentTime > 0;
    if (isLink && navigator.onLine && reconnects.current < (started ? MAX_RECONNECTS : MAX_FIRST_TRIES)) {
      reconnects.current += 1;
      setLoading(true);
      setError(started ? 'Se cortó la señal. Reconectando…' : 'La canción tarda en llegar. Probando de nuevo…');
      reconnectTimer.current = window.setTimeout(() => void play(current, true), 1500 * reconnects.current);
      return;
    }
    audio.pause();
    failures.current += 1;
    setLoading(false);
    if (!isLink) {
      setError('El navegador no puede leer este archivo.');
    } else if (!navigator.onLine) {
      setError('No hay internet. Los sonidos de fondo sí funcionan.');
      return;
    } else if (failures.current >= Math.min(queue.length, MAX_SKIPS)) {
      setError('La música no llega con esta conexión. Prueba con datos móviles o con un sonido de fondo.');
      return;
    } else {
      setError('Esta canción no abre ahora. Pasando a la siguiente…');
    }
    if (queue.length > 1 && failures.current < queue.length && queue.some((song) => song.id === current.id)) {
      reconnectTimer.current = window.setTimeout(() => step(1), 1800);
    }
  }, [current, play, queue, step]);
  useEffect(() => { onFailure.current = fail; }, [fail]);

  useEffect(() => {
    const events: Record<string, () => void> = {
      playing: () => {
        window.clearTimeout(watchdog.current);
        reconnects.current = 0;
        failures.current = 0;
        setPlaying(true);
        setLoading(false);
        setError('');
      },
      waiting: () => {
        setLoading(true);
        if (current?.url.startsWith('https:')) watch();
      },
      pause: () => setPlaying(false),
      ended: finish,
      error: () => onFailure.current(),
    };
    Object.entries(events).forEach(([name, handler]) => audio.addEventListener(name, handler));
    return () => Object.entries(events).forEach(([name, handler]) => audio.removeEventListener(name, handler));
  }, [current, finish, watch]);

  // Controles de la pantalla de bloqueo y del teclado.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return undefined;
    const session = navigator.mediaSession;
    session.metadata = current
      ? new MediaMetadata({ title: current.titulo, artist: current.artista, album: 'Lunario', artwork: [current.portada ? { src: current.portada, sizes: '480x480' } : { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }] })
      : null;
    session.playbackState = !current ? 'none' : playing ? 'playing' : 'paused';
    const many = queue.length > 1;
    session.setActionHandler('play', current ? toggle : null);
    session.setActionHandler('pause', current ? toggle : null);
    session.setActionHandler('nexttrack', many ? () => step(1) : null);
    session.setActionHandler('previoustrack', many ? () => step(-1) : null);
    return undefined;
  }, [current, playing, queue.length, step, toggle]);

  const video = {
    ready: (player: VideoPlayer) => {
      videoPlayer.current = player;
      player.setVolume(memory.volume * 100);
      setLoading(false);
      reconnectTimer.current = window.setTimeout(video.blocked, 3500);
    },
    /** El navegador no deja empezar solo: hace falta un toque sobre el propio video. */
    blocked: () => {
      setLoading(false);
      setPlaying(false);
      setError('Toca el video para que empiece a sonar.');
    },
    // Estados de YouTube: 0 terminó, 1 suena, 2 en pausa, 3 cargando.
    change: (value: number) => {
      if (value === 1 || value === 2 || value === 3) window.clearTimeout(reconnectTimer.current);
      if (value === 0) { setPlaying(false); finish(); }
      if (value === 1) { failures.current = 0; setError(''); setPlaying(true); setLoading(false); }
      if (value === 2) setPlaying(false);
      if (value === 3) setLoading(true);
    },
    fail: (code: number) => {
      setPlaying(false);
      setLoading(false);
      setError(code === 101 || code === 150 ? 'Este video no se puede reproducir fuera de YouTube. Búscalo en el catálogo.' : 'YouTube no abre en esta conexión. Prueba con el catálogo o con datos móviles.');
      failures.current += 1;
      if (queue.length > 1 && failures.current < queue.length) reconnectTimer.current = window.setTimeout(() => step(1), 3500);
    },
    gone: () => {
      videoPlayer.current = null;
      setPlaying(false);
    },
  };

  return {
    video, videoOn, songs, current, playing, loading, error, toggle, close,
    play: (song: Song) => void play(song),
    /** Escucha algo que todavía no está guardado, seguido del resto de la lista. */
    tryOut: (song: Song, list: Song[] = [song]) => {
      setPreview(list);
      void play(song);
    },
    next: () => step(1),
    previous: () => {
      if (!videoOn && audio.currentTime > 4 && Number.isFinite(audio.duration)) audio.currentTime = 0;
      else step(-1);
    },
    hasMany: queue.length > 1,
    volume: memory.volume,
    shuffle: memory.shuffle,
    repeat: memory.repeat,
    setVolume: (volume: number) => setMemory((value) => ({ ...value, volume })),
    toggleShuffle: () => setMemory((value) => ({ ...value, shuffle: !value.shuffle })),
    cycleRepeat: () => setMemory((value) => ({ ...value, repeat: value.repeat === 'todas' ? 'una' : value.repeat === 'una' ? 'no' : 'todas' })),
  };
}

export type PlayerController = ReturnType<typeof usePlayer>;
