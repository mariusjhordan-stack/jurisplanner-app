import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { ThemeId } from '../data/temas';
import type { Emblem } from '../utils/career';
import DueMoon from './DueMoon';
import SeasonDecor from './SeasonDecor';

const COLUMNS = [78, 124, 170, 216, 262, 308];
const STARS = [[24, 48], [70, 22], [128, 60], [172, 18], [30, 118], [392, 34], [404, 104], [212, 44], [104, 96], [366, 14]];
const WINDOWS = [94, 140, 232, 278].flatMap((x) => [[x, 170], [x, 210]]);

const EMBLEMS: Record<Emblem, ReactNode> = {
  balanza: <path d="M0-11V10M-7 10H7M-13-6Q0-12 13-6M-13-6l-4 9h8ZM13-6 9 3h8Z" />,
  salud: <path d="M-4-11h8v7h7v8H4v7h-8V4h-7v-8h7Z" />,
  engranaje: <><circle r="6.500" /><circle r="1.800" /><path d="M0-11v4M0 7v4M-11 0h4M7 0h4M-8-8l3 3M5 5l3 3M8-8 5-5M-5 5l-3 3" /></>,
  barras: <path d="M-12 10h24M-9 10V2h4v8M-2 10V-4h4v14M5 10v-20h4v20" />,
  pincel: <path d="M11-11-2 3M-2 3q-7-2-8 4 0 4-3 4 9 2 12-3 2-3-1-5Z" />,
  atomo: <><circle r="2" /><ellipse rx="12" ry="4.500" /><ellipse rx="12" ry="4.500" transform="rotate(60)" /><ellipse rx="12" ry="4.500" transform="rotate(120)" /></>,
  libro: <path d="M0-6q-7-5-14-2V8q7-3 14 2 7-5 14-2V-8Q7-11 0-6ZM0-6v16" />,
};

interface CampusSceneProps {
  /** Días que faltan para el próximo plazo: la luna se llena al acercarse. */
  days: number;
  theme: ThemeId;
  emblem: Emblem;
  /** De 0 a 1: cuánto de lo de hoy está hecho. Enciende las ventanas. */
  progress: number;
}

/** El campus cambia con la hora, la temporada, la carrera y lo que se avanza en el día. */
export default function CampusScene({ days, theme, emblem, progress }: CampusSceneProps) {
  const lit = Math.round(Math.min(1, Math.max(0, progress)) * WINDOWS.length);
  const complete = lit === WINDOWS.length;
  const [shooting, setShooting] = useState<{ id: number; x: number; y: number }[]>([]);
  const nextId = useRef(0);

  /** Cada toque en el cielo lanza una estrella fugaz desde ese punto. */
  const shoot = (event: MouseEvent<SVGSVGElement>) => {
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    if (y > 200) return;
    nextId.current += 1;
    setShooting((current) => [...current.slice(-5), { id: nextId.current, x, y }]);
  };

  return (
    <svg viewBox="0 0 420 300" className="campus" onClick={shoot} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <g className="layer-far">
        {STARS.map(([x, y], index) => <circle key={x} cx={x} cy={y} r={index % 3 === 0 ? 1.8 : 1.1} className="scene-star" style={{ animationDelay: `${index * -0.8}s` }} />)}
        <path d="M30 26 78 46" className="scene-comet" />
        <circle cx="300" cy="74" r="80" className="scene-halo" />
        <g transform="translate(244 18)"><DueMoon days={days} size={112} /></g>
        <g className="scene-clouds">
          <path d="M20 88q3-18 22-17 9-17 28-9 21-4 23 14 15 1 14 12H20Z" />
          <path d="M318 122q3-13 17-12 7-13 21-7 16-3 17 11 12 1 11 8h-66Z" />
        </g>
      </g>
      {complete && [[60, 40], [150, 24], [350, 60], [96, 84], [250, 30]].map(([x, y], index) => (
        <path key={x} d={`M${x} ${y}l46 20`} className="scene-shooting" style={{ animationDelay: `${0.5 + index * 0.35}s` }} />
      ))}
      {shooting.map(({ id, x, y }) => (
        <path key={id} d={`M${x} ${y}l64 28`} className="scene-shooting" onAnimationEnd={() => setShooting((current) => current.filter((item) => item.id !== id))} />
      ))}
      <path d="M0 300C36 224 96 204 168 194s200-6 252 106Z" className="scene-far" />
      <g className="layer-near">
        <path d="M52 136 200 76l148 60Z" className="scene-stone" />
        <path d="M200 76l148 60h-18L200 84Z" className="scene-edge" />
        <path d="M92 130 200 87l108 43Z" className="scene-recess" />
        <g key={emblem} className="scene-emblem"><g transform="translate(200 113)">{EMBLEMS[emblem]}</g></g>
        <rect x="52" y="136" width="296" height="16" className="scene-stone" />
        <rect x="52" y="136" width="296" height="2" className="scene-edge" />
        <rect x="66" y="152" width="268" height="104" className="scene-recess" />
        {WINDOWS.map(([x, y], index) => (
          <path key={`${x}-${y}`} d={`M${x} ${y + 28}v-18a14 14 0 0 1 28 0v18Z`} transform="translate(0 0)" className={`scene-window ${index < lit ? 'is-lit' : ''}`} style={{ transitionDelay: `${index * 90}ms` }} />
        ))}
        <path d="M182 256v-62a18 18 0 0 1 36 0v62Z" className="scene-door" />
        {COLUMNS.map((x) => (
          <g key={x}>
            <rect x={x - 4} y="152" width="22" height="6" className="scene-stone" />
            <rect x={x} y="158" width="14" height="92" className="scene-stone" />
            <rect x={x + 11} y="158" width="3" height="92" className="scene-edge" />
            <rect x={x - 4} y="250" width="22" height="6" className="scene-stone" />
          </g>
        ))}
        <path d="M46 256h308v11H46ZM32 269h336v12H32ZM16 283h368v17H16Z" className="scene-stone" />
        <path d="M46 256h308v1.500H46ZM32 269h336v1.500H32ZM16 283h368v1.500H16Z" className="scene-edge" />
        <path d="M28 300c-14-44-6-92 6-122 12 30 20 78 6 122Z" className="scene-tree" /><path d="M382 300c-14-44-6-84 6-110 12 26 20 66 6 110Z" className="scene-tree is-late-sway" />
        <SeasonDecor theme={theme} />
      </g>
    </svg>
  );
}
