import { useState } from 'react';
import type { Song } from '../types';
import { getYouTubeId } from '../utils/youtube';

/** Portada de la canción. Si no tiene o no carga, una luna sobre el color del tema. */
export default function SongCover({ song, className = '' }: { song: Song; className?: string }) {
  const [broken, setBroken] = useState('');
  const video = getYouTubeId(song.url);
  const source = song.portada ?? (video ? `https://i.ytimg.com/vi/${video}/mqdefault.jpg` : '');
  if (source && broken !== source) return <img src={source} alt="" loading="lazy" className={`song-cover ${className}`} onError={() => setBroken(source)} />;
  return <span className={`song-cover is-drawn ${className}`} data-tone={Math.abs(song.id) % 4} aria-hidden="true" />;
}
