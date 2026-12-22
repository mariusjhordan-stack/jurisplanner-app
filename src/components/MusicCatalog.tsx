import { useEffect, useState } from 'react';
import { ArrowUpRight, Heart, LoaderCircle, Pause, Play, Search } from 'lucide-react';
import type { PlayerController } from '../hooks/usePlayer';
import type { Song } from '../types';
import { GENRES, getPopular, searchSongs } from '../utils/catalog';
import SongCover from './SongCover';

type Query = { kind: 'genre' | 'text'; value: string };

/** Canciones completas, en audio, sin salir de la app. */
export default function MusicCatalog({ player, saved, onSave, initial = '' }: { player: PlayerController; saved: Song[]; onSave: (song: Song) => void; initial?: string }) {
  const [text, setText] = useState(initial);
  const [query, setQuery] = useState<Query>(initial ? { kind: 'text', value: initial } : { kind: 'genre', value: 'Lo-Fi' });
  const [songs, setSongs] = useState<Song[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    (query.kind === 'genre' ? getPopular : searchSongs)(query.value, controller.signal).then(setSongs).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      console.error('No se pudo consultar el catálogo.', error);
      setFailed(true);
    });
    return () => controller.abort();
  }, [query]);

  const ask = (next: Query) => {
    if (!next.value || (next.kind === query.kind && next.value === query.value && !failed)) return;
    setSongs(null);
    setFailed(false);
    setQuery(next);
  };

  return (
    <section className="mb-10" aria-labelledby="catalog-title">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <h2 id="catalog-title" className="text-3xl text-ink">Descubre música</h2>
          <p className="mt-1 text-sm text-muted">Canciones completas de artistas independientes. Tocas una y suena el resto de la lista.</p>
        </div>
        <form className="catalog-search" role="search" onSubmit={(event) => { event.preventDefault(); ask({ kind: 'text', value: text.trim() }); }}>
          <Search size={18} aria-hidden="true" />
          <input type="search" value={text} maxLength={100} placeholder="Canción, artista o ambiente" aria-label="Buscar canciones" onChange={(event) => setText(event.target.value)} />
          <button type="submit">Buscar</button>
        </form>
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Géneros">
        {GENRES.map(([value, label]) => <button key={value} type="button" className="choice shrink-0" aria-pressed={query.kind === 'genre' && query.value === value} onClick={() => ask({ kind: 'genre', value })}>{label}</button>)}
      </div>
      <div aria-live="polite">
        {failed ? <p className="card text-sm text-ink">No se pudo abrir el catálogo. Revisa tu conexión y elige otro género.</p>
          : !songs ? <p className="flex min-h-40 items-center justify-center gap-2 text-sm text-muted"><LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> Buscando canciones</p>
            : !songs.length ? <p className="card text-sm text-ink">No encontramos esa canción aquí. En este catálogo publican artistas independientes: prueba con un ambiente, como «piano» o «lluvia».</p>
              : (
                <ul className="catalog-grid">
                  {songs.map((song) => {
                    const active = player.current?.id === song.id;
                    const isSaved = saved.some((item) => item.url === song.url);
                    return (
                      <li key={song.id} className={`catalog-song ${active ? 'is-active' : ''}`}>
                        <button type="button" className="catalog-play" onClick={() => (active ? player.toggle() : player.tryOut(song, songs))} aria-label={`${active && player.playing ? 'Pausar' : 'Escuchar'} ${song.titulo}`}>
                          <SongCover song={song} />
                          <span className="catalog-icon">{active && player.loading ? <LoaderCircle size={20} className="animate-spin" aria-hidden="true" /> : active && player.playing ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}</span>
                        </button>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{song.titulo}</span>
                          <a className="flex max-w-full items-center gap-1 text-sm text-muted hover:underline" href={song.pagina} target="_blank" rel="noopener noreferrer" aria-label={`${song.artista}, ver en Audius`}><span className="truncate">{song.artista}</span><ArrowUpRight size={13} className="shrink-0" aria-hidden="true" /></a>
                        </span>
                        <button type="button" className="icon-button" disabled={isSaved} aria-label={isSaved ? `${song.titulo} ya está en tus discos` : `Guardar ${song.titulo}`} onClick={() => onSave(song)}><Heart size={17} className={isSaved ? 'text-primary' : ''} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" /></button>
                      </li>
                    );
                  })}
                </ul>
              )}
      </div>
      <p className="mt-4 text-sm text-muted">Música de Audius, un catálogo abierto. Las canciones muy conocidas pueden no estar.</p>
    </section>
  );
}
