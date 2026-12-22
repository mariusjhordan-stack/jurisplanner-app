import type { CSSProperties } from 'react';
import type { ThemeId } from '../data/temas';

type FallStyle = CSSProperties & { '--rest': string };

const FALLING = Array.from({ length: 16 }, (_, index) => ({ x: (index * 67) % 420, size: 1.6 + (index % 3), delay: -(index * 1.7), rest: (index * 97) % 280 }));
const BURSTS = [[84, 58, 30], [196, 36, 24], [388, 60, 22]] as const;
const RAYS = Array.from({ length: 12 }, (_, index) => (index * Math.PI) / 6);

function Falling({ kind }: { kind: 'snow' | 'petal' }) {
  return FALLING.map(({ x, size, delay, rest }) => (
    <g key={x} className="falling" style={{ animationDelay: `${delay}s`, '--rest': `${rest}px` } as FallStyle}>
      {kind === 'snow'
        ? <circle cx={x} cy="0" r={size * 0.8} fill="#fff" />
        : <ellipse cx={x} cy="0" rx={size * 1.5} ry={size * 0.8} fill="#f7a9c1" transform={`rotate(${x} ${x} 0)`} />}
    </g>
  ));
}

function Lights({ colors }: { colors: string[] }) {
  return (
    <>
      <path d="M58 153q24 15 48 0t48 0 48 0 48 0 48 0 48 0" fill="none" stroke="#00000055" strokeWidth="1.2" />
      {Array.from({ length: 13 }, (_, index) => (
        <circle key={index} cx={58 + index * 24} cy={index % 2 ? 161 : 154} r="3.4" fill={colors[index % colors.length]} className="twinkle" style={{ animationDelay: `${(index % 4) * -0.8}s` }} />
      ))}
    </>
  );
}

function Fireworks() {
  return BURSTS.map(([x, y, radius], burst) => (
    <g key={x} className="twinkle" style={{ animationDelay: `${burst * -1.1}s` }} stroke={burst === 1 ? '#fff' : 'var(--lit)'} strokeWidth="1.8" strokeLinecap="round">
      {RAYS.map((angle) => (
        <path key={angle} d={`M${x + Math.cos(angle) * radius * 0.35} ${y + Math.sin(angle) * radius * 0.35}L${x + Math.cos(angle) * radius} ${y + Math.sin(angle) * radius}`} />
      ))}
    </g>
  ));
}

/** Adornos del campus según la temporada. Comparte coordenadas con CampusScene. */
export default function SeasonDecor({ theme }: { theme: ThemeId }) {
  switch (theme) {
    case 'navidad': return (
      <>
        <path d="M46 138 200 70l154 68c-8 5-14-2-22-4L200 82 70 133c-8 2-14 9-24 5Z" fill="#fff" />
        <Lights colors={['#ff6b62', '#ffd977', '#8fe0ad', '#fff']} />
        <circle cx="200" cy="206" r="10" fill="none" stroke="#2f7d57" strokeWidth="5" />
        <path d="m200 214-6 7 6-3 6 3Z" fill="#e04848" />
        <path d="M34 160 8 300h52Z" fill="#1f6147" /><path d="M388 172l-24 128h48Z" fill="#1f6147" />
        {[[30, 200], [40, 226], [24, 252], [44, 270], [385, 208], [394, 236], [380, 262]].map(([x, y], index) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="3.4" fill={index % 2 ? '#ffd977' : '#ff6b62'} className="twinkle" style={{ animationDelay: `${index * -0.6}s` }} />
        ))}
        <path d="m34 146 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="var(--lit)" />
        <path d="M-190 302c80-2 130-18 200-14 60 3 110 6 180-2s150-12 330 8 90 8 190 12v6H-190Z" fill="#fff" />
        <Falling kind="snow" />
      </>
    );
    case 'anionuevo': return <><Fireworks /><Lights colors={['var(--lit)', '#fff']} /></>;
    case 'patrias': return (
      <>
        <Fireworks />
        {[106, 152, 244, 290].map((x) => (
          <g key={x}><path d={`M${x - 10} 158h20v52l-10-8-10 8Z`} fill="#fff" /><path d={`M${x - 10} 158h6.7v46.6l-6.7 5.4ZM${x + 3.3} 158h6.7v52l-6.7-5.4Z`} fill="#d91f34" /></g>
        ))}
        <path d="M200 74V30" stroke="var(--lit)" strokeWidth="2.5" />
        <path d="M201 31q12-6 22 0t22 0v25q-12 6-22 0t-22 0Z" fill="#fff" />
        <path d="M201 31q8-4 14.600-2.600v25.200Q209 52 201 56ZM230.500 33.400Q238 35 245 31v25q-7 4-14.500 2.400Z" fill="#d91f34" />
      </>
    );
    case 'primavera': return (
      <>
        {[[34, 208], [388, 214]].map(([x, y]) => (
          <g key={x}>
            <path d={`M${x} 300V${y}`} stroke="#6b4a3a" strokeWidth="7" />
            {[[0, -22, 28], [-20, 0, 22], [20, 0, 22], [0, 10, 22]].map(([dx, dy, r]) => <circle key={`${dx}${dy}`} cx={x + dx} cy={y + dy} r={r} fill={dy < 0 ? '#f9bfd0' : '#f29ab6'} />)}
          </g>
        ))}
        <Falling kind="petal" />
      </>
    );
    case 'criolla': return (
      <>
        <path d="M0 66q105 44 210 12t210 0" fill="none" stroke="var(--night-soft)" strokeWidth="1.2" />
        {[[42, 83], [108, 94], [174, 88], [372, 73]].map(([x, y], index) => (
          <g key={x} className="twinkle" style={{ animationDelay: `${index * -0.9}s` }}>
            <rect x={x - 5} y={y} width="10" height="3" fill="#7a3a16" /><rect x={x - 9} y={y + 3} width="18" height="22" rx="8" fill={index % 2 ? '#ff8d3a' : 'var(--lit)'} /><rect x={x - 5} y={y + 25} width="10" height="3" fill="#7a3a16" />
          </g>
        ))}
        {[[72, 288], [346, 288]].map(([x, y]) => (
          <g key={x}><ellipse cx={x} cy={y} rx="15" ry="11" fill="#e8792b" /><ellipse cx={x} cy={y} rx="6" ry="11" fill="#f79a4b" /><path d={`M${x} ${y - 10}q1-6 5-7`} stroke="#5a7a35" strokeWidth="3" fill="none" /></g>
        ))}
      </>
    );
    default: return null;
  }
}
