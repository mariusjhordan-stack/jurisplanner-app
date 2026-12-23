import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, AudioLines, CloudRain, FileMusic, Flame, Heart, Link2, LoaderCircle, Pause, Play, Plus, Radio, SkipBack, SkipForward, Waves, Wind, X } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useAppActions } from '../context/AppContext';
import type { PlayerController } from '../hooks/usePlayer';
import type { Song } from '../types';
import { deleteAudio, saveAudio } from '../utils/audioStore';
import { searchStations, type Station } from '../utils/radio';
import { createFileUrl, getFileId, getSongKind, getSongLink, isAudioFile, isPlayable, isWebLink, readFileName } from '../utils/songs';
import { SOUNDS } from '../utils/sounds';
import { getVideoDetails, getYouTubeId } from '../utils/youtube';
import MusicCatalog from './MusicCatalog';
import SongCover from './SongCover';
import EditDelete from './EditDelete';
import PageHeader from './PageHeader';
import Turntable from './Turntable';

const MOMENTS = ['estudiar', 'relajarse', 'bailar', 'ánimo'];
const SOUND_ICONS = [CloudRain, Waves, Flame, Wind];
const STYLES = [['lofi', 'Lofi'], ['classical', 'Clásica'], ['piano', 'Piano'], ['jazz', 'Jazz'], ['ambient', 'Ambiental'], ['cumbia', 'Cumbia'], ['salsa', 'Salsa'], ['rock', 'Rock']];
const WAYS = [['files', 'Mis archivos', FileMusic], ['radio', 'Radios en vivo', Radio], ['link', 'Un enlace', Link2]] as const;
type Way = (typeof WAYS)[number][0];
type SongDraft = Pick<Song, 'titulo' | 'artista' | 'momento' | 'nota_personal' | 'url'>;

/** Lleva la vista al formulario al abrirlo. */
const reveal = (node: HTMLElement | null) => node?.scrollIntoView({ block: 'center' });

const toStationSong = (station: Station): Song => ({
  id: Date.now(), titulo: station.name, artista: station.place ? `Radio, ${station.place}` : 'Radio en vivo', momento: 'radio', nota_personal: '', url: station.url, favorita: false,
});

async function storeFile(file: File): Promise<string> {
  const id = uuidv4();
  await saveAudio(id, file);
  return createFileUrl(id);
}

function getStoreError(error: unknown): string {
  return error instanceof DOMException && error.name === 'QuotaExceededError'
    ? 'No queda espacio en este dispositivo. Borra alguna canción y vuelve a intentarlo.'
    : 'No se pudo guardar el archivo en este navegador.';
}

export default function SongsView({ player }: { player: PlayerController }) {
  const { updateCollection } = useAppActions();
  const [filter, setFilter] = useState('');
  const [adding, setAdding] = useState<Way | null>(null);
  const [editing, setEditing] = useState<Song | null>(null);
  const [message, setMessage] = useState('');
  /** Canción de YouTube que se quiere encontrar en el catálogo. */
  const [lookup, setLookup] = useState('');
  const { songs, current, playing } = player;
  const featured = current ?? songs.find((song) => song.favorita && isPlayable(song)) ?? songs.find(isPlayable) ?? SOUNDS[0];
  const filters = [...new Set(songs.map((song) => song.momento.toLocaleLowerCase('es')).filter(Boolean))];
  const visible = songs.filter((song) => !filter || (filter === 'favoritas' ? song.favorita : song.momento.toLocaleLowerCase('es') === filter));

  const add = (items: Song[]) => updateCollection((state) => ({ songs: [...state.songs, ...items] }));
  const change = (id: number, next: Partial<Song>) => updateCollection((state) => ({ songs: state.songs.map((song) => song.id === id ? { ...song, ...next } : song) }));

  const remove = (song: Song) => {
    if (!window.confirm(`¿Eliminar «${song.titulo}» de tu música?`)) return;
    const fileId = getFileId(song);
    if (current?.id === song.id) player.close();
    updateCollection((state) => ({ songs: state.songs.filter((item) => item.id !== song.id) }));
    if (editing?.id === song.id) setEditing(null);
    if (fileId) void deleteAudio(fileId).catch((error: unknown) => console.error('No se borró el audio.', error));
  };

  const openEditor = (song: Song) => {
    setAdding(null);
    setEditing(song);
  };

  const shelf = (
    <section className="mb-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl text-ink">Tus discos</h2>
        {songs.length > 1 && <div className="flex flex-wrap gap-2">
          {['', 'favoritas', ...filters].map((value) => <button key={value} type="button" className="choice" aria-pressed={filter === value} onClick={() => setFilter(value)}>{value || 'todos'}</button>)}
        </div>}
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-5 gap-y-7">
        {visible.map((song, index) => {
          const external = getSongKind(song) === 'externa';
          const active = current?.id === song.id;
          const cover = <><span className="record-peek" aria-hidden="true" /><span className={`record-face ${song.portada || getSongKind(song) === 'video' ? 'has-cover' : ''}`}>{(song.portada || getSongKind(song) === 'video') && <SongCover song={song} />}{!song.portada && getSongKind(song) !== 'video' && <span>{song.titulo}</span>}{external && <ArrowUpRight size={18} className="absolute right-3 top-3" aria-hidden="true" />}</span></>;
          return (
            <li key={song.id} className="min-w-0">
              {external
                ? <a className="record-cover" data-tone={index % 4} href={getSongLink(song)} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${song.titulo} en su página`}>{cover}</a>
                : <button type="button" className={`record-cover ${active && playing ? 'is-playing' : ''}`} data-tone={index % 4} onClick={() => (active ? player.toggle() : player.play(song))} aria-label={`${active && playing ? 'Pausar' : 'Reproducir'} ${song.titulo}`}>{cover}</button>}
              <p className="mt-2 min-w-0">
                <span className="block truncate text-sm font-medium text-ink">{song.titulo}</span>
                <span className="block truncate text-sm text-muted">{external ? 'Se abre en su página' : song.artista || 'Sin artista'}</span>
              </p>
              <div className="-ml-2 flex">
                <button type="button" className="icon-button" aria-pressed={song.favorita} aria-label={`Marcar ${song.titulo} como favorita`} onClick={() => change(song.id, { favorita: !song.favorita })}><Heart size={16} className={song.favorita ? 'text-primary' : ''} fill={song.favorita ? 'currentColor' : 'none'} aria-hidden="true" /></button>
                {getSongKind(song) === 'video' && <button type="button" className="icon-button" title="Buscar en solo audio" aria-label={`Buscar ${song.titulo} en solo audio`} onClick={() => setLookup(`${song.titulo} ${song.artista}`.trim())}><AudioLines size={16} aria-hidden="true" /></button>}
                <EditDelete name={song.titulo} onEdit={() => openEditor(song)} onDelete={() => remove(song)} />
              </div>
            </li>
          );
        })}
        <li><button type="button" className="record-add" onClick={() => { setEditing(null); setAdding('files'); }}><Plus size={24} aria-hidden="true" /> Añadir música</button></li>
      </ul>
    </section>
  );

  return (
    <section className="animate-fade-in">
      <PageHeader
        title="Tu música"
        subtitle="Pon algo y sigue con lo tuyo: no deja de sonar al cambiar de sección."
        action={<button type="button" className="btn-primary inline-flex items-center gap-2 text-sm" aria-expanded={Boolean(adding)} onClick={() => { setEditing(null); setAdding(adding ? null : 'files'); }}><Plus size={16} aria-hidden="true" /> Añadir música</button>}
      >
        <div className="deck">
          <Turntable spinning={playing} loaded={Boolean(current)} title={featured.titulo} cover={featured.portada} />
          <div className="min-w-0">
            <p className="outlook-soft text-sm">{current ? (playing ? 'Sonando ahora' : 'En el tocadiscos') : 'Listo para sonar'}</p>
            <h2 className="mt-1 break-words text-2xl leading-tight sm:text-3xl">{featured.titulo}</h2>
            {featured.artista && <p className="outlook-soft mt-1 text-sm">{featured.artista}</p>}
            {featured.nota_personal && <p className="outlook-soft mt-2 max-w-sm text-sm leading-relaxed">{featured.nota_personal}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {current && player.hasMany && <button type="button" className="btn-night deck-step" onClick={player.previous} aria-label="Disco anterior"><SkipBack size={17} aria-hidden="true" /></button>}
              <button type="button" className="btn-night is-lit" onClick={() => (current ? player.toggle() : player.play(featured))}>
                {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
                {playing ? 'Pausar' : current ? 'Seguir' : 'Reproducir'}
              </button>
              {current && player.hasMany && <button type="button" className="btn-night deck-step" onClick={player.next} aria-label="Disco siguiente"><SkipForward size={17} aria-hidden="true" /></button>}
            </div>
          </div>
        </div>
      </PageHeader>

      {message && <p role="status" className="card mb-5 flex items-center gap-3 !py-3 text-sm text-ink"><span className="flex-1">{message}</span><button type="button" className="icon-button" onClick={() => setMessage('')} aria-label="Cerrar aviso"><X size={16} aria-hidden="true" /></button></p>}

      {adding && (
        <section className="card mb-6 sm:!p-6" aria-label="Añadir música" ref={reveal}>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {WAYS.map(([id, label, Icon]) => <button key={id} type="button" className="choice inline-flex items-center gap-2" aria-pressed={adding === id} onClick={() => setAdding(id)}><Icon size={15} aria-hidden="true" /> {label}</button>)}
            <button type="button" className="icon-button ml-auto" onClick={() => setAdding(null)} aria-label="Cerrar"><X size={17} aria-hidden="true" /></button>
          </div>
          {adding === 'files' && <AddFiles onAdd={(items) => { add(items); setAdding(null); if (!current && items[0]) player.play(items[0]); }} onMessage={setMessage} />}
          {adding === 'radio' && <AddRadio player={player} saved={songs} onAdd={(song) => add([song])} />}
          {adding === 'link' && <SongForm submit="Guardar enlace" askUrl initial={{ titulo: '', artista: '', momento: 'estudiar', nota_personal: '', url: '' }} onCancel={() => setAdding(null)} onSave={(draft) => { add([{ ...draft, id: Date.now(), favorita: false }]); setAdding(null); }} />}
        </section>
      )}

      {editing && (
        <section key={editing.id} ref={reveal} className="card mb-6 sm:!p-6" aria-label={`Editar ${editing.titulo}`}>
          <h2 className="mb-4 text-xl text-ink">Editar canción</h2>
          <SongForm
            key={editing.id}
            submit="Guardar cambios"
            initial={editing}
            askUrl={!getFileId(editing)}
            onCancel={() => setEditing(null)}
            onReplace={async (file) => {
              const previous = getFileId(editing);
              const url = await storeFile(file);
              change(editing.id, { url });
              setEditing({ ...editing, url });
              if (previous) await deleteAudio(previous);
            }}
            onSave={(draft) => { change(editing.id, draft); setEditing(null); }}
          />
        </section>
      )}

      {songs.length > 0 && shelf}

      <details className="help-note">
        <summary>¿No te suena la música?</summary>
        <ul>
          <li>Sube el volumen del dispositivo y quita el modo silencio.</li>
          <li>En el celular, un enlace de YouTube puede pedir que toques el video una vez.</li>
          <li>En redes compartidas, como la de la universidad, el catálogo limita cuántas canciones entrega. Espera un momento o usa tus datos móviles.</li>
          <li>Los sonidos para concentrarte y tus archivos funcionan sin internet.</li>
        </ul>
      </details>

      <MusicCatalog key={lookup} initial={lookup} player={player} saved={songs} onSave={(song) => add([song])} />

      <section className="mb-10">
        <h2 className="mb-3 text-2xl text-ink">Sonidos para concentrarte</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {SOUNDS.map((sound, index) => {
            const Icon = SOUND_ICONS[index];
            const active = current?.id === sound.id;
            return (
              <button key={sound.id} type="button" className="sound-tile" data-sound={index} aria-pressed={active && playing} onClick={() => (active ? player.toggle() : player.play(sound))}>
                <Icon size={24} aria-hidden="true" />
                <span className="min-w-0"><span className="block font-serif text-xl leading-tight">{sound.titulo}</span><span className="block text-sm">{active && playing ? 'Sonando' : sound.nota_personal}</span></span>
              </button>
            );
          })}
        </div>
      </section>

      {songs.length === 0 && shelf}
    </section>
  );
}

function AddFiles({ onAdd, onMessage }: { onAdd: (songs: Song[]) => void; onMessage: (text: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [over, setOver] = useState(false);

  const receive = async (list: FileList) => {
    const files = [...list];
    const audios = files.filter(isAudioFile);
    if (!audios.length) {
      onMessage('Elige archivos de audio, por ejemplo MP3 o M4A.');
      return;
    }
    setSaving(true);
    const added: Song[] = [];
    let problem = files.length > audios.length ? 'Se omitieron los archivos que no eran de audio.' : '';
    for (const file of audios) {
      try {
        const url = await storeFile(file);
        added.push({ ...readFileName(file.name), id: Date.now() + added.length, momento: 'estudiar', nota_personal: '', url, favorita: false });
      } catch (error) {
        problem = getStoreError(error);
        break;
      }
    }
    setSaving(false);
    // Pide al navegador que no borre la música si le falta espacio.
    void navigator.storage?.persist?.().catch(() => false);
    if (added.length) onAdd(added);
    onMessage([added.length ? `${added.length === 1 ? 'Se añadió 1 canción' : `Se añadieron ${added.length} canciones`}.` : '', problem].filter(Boolean).join(' '));
  };

  return (
    <>
      <button
        type="button"
        className={`drop-zone ${over ? 'is-over' : ''}`}
        disabled={saving}
        onClick={() => input.current?.click()}
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => { event.preventDefault(); setOver(false); void receive(event.dataTransfer.files); }}
      >
        {saving ? <LoaderCircle size={30} className="animate-spin" aria-hidden="true" /> : <FileMusic size={30} aria-hidden="true" />}
        <span className="font-serif text-2xl">{saving ? 'Guardando tu música…' : 'Elige canciones o arrástralas aquí'}</span>
        <span className="text-sm text-muted">MP3, M4A, OGG, WAV o FLAC. Puedes elegir varias a la vez.</span>
      </button>
      <input ref={input} type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac" multiple className="hidden" aria-label="Archivos de música" onChange={(event) => { if (event.currentTarget.files?.length) void receive(event.currentTarget.files); event.currentTarget.value = ''; }} />
      <p className="mt-3 text-sm text-muted">Se guardan solo en este dispositivo y suenan sin conexión. No entran en la copia de seguridad ni en la nube.</p>
    </>
  );
}

function AddRadio({ player, saved, onAdd }: { player: PlayerController; saved: Song[]; onAdd: (song: Song) => void }) {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('lofi');
  const [stations, setStations] = useState<Station[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    searchStations(query, controller.signal).then(setStations).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      console.error('No se pudieron buscar radios.', error);
      setFailed(true);
    });
    return () => controller.abort();
  }, [query]);

  const search = (value: string) => {
    if (!value.trim() || value === query) return;
    setStations(null);
    setFailed(false);
    setQuery(value);
  };

  return (
    <>
      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); search(text.trim()); }}>
        <input className="input-field" type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder="Nombre o estilo de radio" aria-label="Buscar radio" />
        <button type="submit" className="btn-primary text-sm">Buscar</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">{STYLES.map(([value, label]) => <button key={value} type="button" className="choice" aria-pressed={query === value} onClick={() => search(value)}>{label}</button>)}</div>
      <div className="mt-4 min-h-24" aria-live="polite">
        {failed ? <p className="text-sm text-late">No se pudo consultar el directorio de radios. Revisa tu conexión y prueba otro estilo.</p>
          : !stations ? <p className="flex items-center gap-2 text-sm text-muted"><LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> Buscando radios…</p>
            : !stations.length ? <p className="text-sm text-muted">No hay radios con ese nombre. Prueba con un estilo de la lista.</p>
              : (
                <ul className="task-list max-h-96 !overflow-y-auto">
                  {stations.map((station) => {
                    const active = player.current?.url === station.url;
                    const isSaved = saved.some((song) => song.url === station.url);
                    return (
                      <li key={station.id} className="flex items-center gap-3 p-3">
                        <button type="button" className="icon-button is-filled" onClick={() => (active ? player.toggle() : player.tryOut(toStationSong(station)))} aria-label={`${active && player.playing ? 'Pausar' : 'Escuchar'} ${station.name}`}>
                          {active && player.loading ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : active && player.playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                        </button>
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-ink">{station.name}</span><span className="block truncate text-sm text-muted">{station.place}</span></span>
                        <button type="button" className="btn-secondary !px-3 text-sm" disabled={isSaved} onClick={() => onAdd(active && player.current ? player.current : toStationSong(station))}>{isSaved ? 'Guardada' : 'Guardar'}</button>
                      </li>
                    );
                  })}
                </ul>
              )}
      </div>
      <p className="mt-3 text-sm text-muted">Emisoras del directorio libre Radio Browser. Cada una decide su programación y sus anuncios.</p>
    </>
  );
}

function SongForm({ initial, askUrl, submit, onSave, onCancel, onReplace }: {
  initial: SongDraft;
  askUrl: boolean;
  submit: string;
  onSave: (draft: SongDraft) => void;
  onCancel: () => void;
  onReplace?: (file: File) => Promise<void>;
}) {
  const [draft, setDraft] = useState<SongDraft>({ titulo: initial.titulo, artista: initial.artista, momento: initial.momento, nota_personal: initial.nota_personal, url: initial.url });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const url = askUrl ? draft.url.trim() : initial.url;
  const external = askUrl && isWebLink(url) && !isPlayable({ ...draft, url, id: 0, favorita: false });
  const moments = [...new Set([...MOMENTS, draft.momento].filter(Boolean))];

  // El nombre y el canal llegan solos al pegar un enlace de YouTube.
  useEffect(() => {
    if (!askUrl || !getYouTubeId(url)) return undefined;
    let active = true;
    getVideoDetails(url).then((details) => {
      if (active && details) setDraft((value) => ({ ...value, titulo: value.titulo || details.titulo, artista: value.artista || details.artista }));
    }).catch(() => undefined);
    return () => { active = false; };
  }, [askUrl, url]);

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (askUrl && !isWebLink(url)) {
      setError('El enlace debe empezar con https://');
      return;
    }
    if (!draft.titulo.trim()) {
      setError('Escribe el nombre de la canción.');
      return;
    }
    onSave({ ...draft, titulo: draft.titulo.trim(), artista: draft.artista.trim(), nota_personal: draft.nota_personal.trim(), url });
  };
  const field = (key: 'titulo' | 'artista' | 'nota_personal' | 'url', label: string, required = false) => (
    <label className="field-label !mb-0">{label}
      <input type={key === 'url' ? 'url' : 'text'} required={required} maxLength={key === 'url' ? 2000 : 160} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} className="input-field mt-2 !font-normal" />
    </label>
  );

  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      {askUrl && <div className="sm:col-span-2">{field('url', 'Enlace de YouTube o de un audio', true)}</div>}
      {field('titulo', 'Canción', true)}
      {field('artista', 'Artista (opcional)')}
      {field('nota_personal', 'Por qué te gusta (opcional)')}
      {askUrl && getYouTubeId(url) && <p className="text-sm leading-relaxed text-muted sm:col-span-2">Sonará aquí mismo, sin abrir YouTube. El video se ve pequeño en una esquina, porque YouTube no permite ocultarlo.</p>}
      {external && <p className="text-sm leading-relaxed text-muted sm:col-span-2">Este enlace se guardará como acceso directo y se abrirá en su página. Para que suene aquí, busca la canción en el catálogo, añade el archivo o usa un enlace de YouTube.</p>}
      <fieldset className="sm:col-span-2">
        <legend className="field-label">Para</legend>
        <div className="flex flex-wrap gap-2">
          {moments.map((moment) => <button key={moment} type="button" className="choice" aria-pressed={draft.momento === moment} onClick={() => setDraft({ ...draft, momento: moment })}>{moment}</button>)}
        </div>
      </fieldset>
      {onReplace && !askUrl && (
        <label className="field-label !mb-0 sm:col-span-2">Cambiar el archivo
          <input type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac" className="mt-2 block w-full text-sm !font-normal text-muted" onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (!file) return;
            if (!isAudioFile(file)) { setError('Elige un archivo de audio.'); return; }
            setError('');
            onReplace(file).then(() => setNotice('Archivo cambiado.')).catch((reason: unknown) => setError(getStoreError(reason)));
          }} />
        </label>
      )}
      {error && <p role="alert" className="text-sm text-late sm:col-span-2">{error}</p>}
      {notice && <p role="status" className="text-sm text-muted sm:col-span-2">{notice}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="btn-primary text-sm">{submit}</button>
        <button type="button" className="btn-secondary text-sm" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
