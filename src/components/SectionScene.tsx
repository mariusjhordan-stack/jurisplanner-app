import type { ReactNode } from 'react';
import DueMoon from './DueMoon';

export type SceneId = 'semana' | 'tareas' | 'calendario' | 'eventos' | 'estudio' | 'cursos' | 'notas' | 'habitos' | 'lectura' | 'ajustes';

const STARS = [[18, 30], [62, 14], [118, 36], [206, 16], [262, 40], [318, 22], [150, 10], [30, 84], [328, 92]];

function MoonAt({ x, y, size, lit = 1 }: { x: number; y: number; size: number; lit?: number }) {
  return <g transform={`translate(${x} ${y})`}><DueMoon lit={lit} size={size} /></g>;
}

function Book({ x, y, width, height, fill, tilt = 0 }: { x: number; y: number; width: number; height: number; fill: string; tilt?: number }) {
  return (
    <g transform={`rotate(${tilt} ${x + width} ${y + height})`}>
      <rect x={x} y={y} width={width} height={height} rx="2" fill={fill} />
      <path d={`M${x + 3} ${y + 10}h${width - 6}M${x + 3} ${y + height - 10}h${width - 6}`} stroke="var(--lit)" strokeWidth="1.6" />
    </g>
  );
}

const SCENES: Record<SceneId, ReactNode> = {
  // Una arcada con una luna por día.
  semana: (
    <>
      <path d="M8 62h324v12H8ZM14 74h312v96H14Z" className="scene-stone" /><path d="M8 62h324v2H8Z" className="scene-edge" />
      {Array.from({ length: 7 }, (_, index) => (
        <g key={index}>
          <path d={`M${22 + index * 43} 170v-58a18 18 0 0 1 36 0v58Z`} className="scene-recess" />
          <MoonAt x={27 + index * 43} y={104} size={26} lit={(index + 1) / 7} />
          <path d={`M${22 + index * 43} 156h36v3h-36Z`} className="scene-stone" />
        </g>
      ))}
    </>
  ),
  // Escritorio con lámpara y expedientes.
  tareas: (
    <>
      <path d="M96 62 28 166h170L132 62Z" fill="var(--lit)" opacity=".16" />
      <path d="M92 64q4-30 24-30t24 30Z" fill="var(--accent)" /><path d="M92 64h48v3H92Z" className="scene-door" />
      <path d="M112 34q2-20 34-14 34 8 30 60v78" fill="none" stroke="var(--lit)" strokeWidth="5" strokeLinecap="round" /><path d="M154 158h44q0-10-22-10t-22 10Z" fill="var(--lit)" />
      <path d="M38 128h92v30H38Z" fill="#fff" opacity=".9" /><path d="M38 137h92M38 147h92" className="scene-line" />
      <path d="m44 104 86 6-2 20-86-2Z" fill="var(--accent-soft)" /><path d="M56 114h44M56 121h30" stroke="var(--night)" strokeWidth="2.500" opacity=".5" /><circle cx="116" cy="120" r="6" fill="var(--primary)" />
      <Book x={214} y={84} width={18} height={74} fill="var(--primary)" /><Book x={234} y={96} width={22} height={62} fill="var(--accent)" /><Book x={262} y={88} width={16} height={70} fill="var(--primary-soft)" tilt={-9} />
      <path d="M0 158h340v12H0Z" className="scene-stone" /><path d="M0 158h340v2H0Z" className="scene-edge" />
    </>
  ),
  // Reloj lunar: doce lunas alrededor del cielo.
  calendario: (
    <>
      <path d="M0 170Q90 120 170 132t170-10v48Z" className="scene-far" />
      <circle cx="170" cy="98" r="78" className="scene-recess" /><circle cx="170" cy="98" r="78" fill="none" stroke="var(--lit)" strokeWidth="2.500" opacity=".7" /><circle cx="170" cy="98" r="42" fill="none" stroke="var(--lit)" strokeOpacity=".4" strokeDasharray="1 7" strokeWidth="3" strokeLinecap="round" />
      {Array.from({ length: 12 }, (_, index) => {
        const angle = (index * Math.PI) / 6 - Math.PI / 2;
        return <MoonAt key={index} x={159 + Math.cos(angle) * 60} y={87 + Math.sin(angle) * 60} size={22} lit={index <= 6 ? index / 6 : (12 - index) / 6} />;
      })}
      <path d="M170 98V58" stroke="var(--on-night)" strokeWidth="4" strokeLinecap="round" /><path d="m170 98 26 14" stroke="var(--lit)" strokeWidth="4" strokeLinecap="round" /><circle cx="170" cy="98" r="5" fill="var(--on-night)" />
    </>
  ),
  // Patio con guirnalda de luces.
  eventos: (
    <>
      <MoonAt x={236} y={10} size={64} />
      <path d="M30 170V72M310 170V72" stroke="var(--night-soft)" strokeWidth="5" strokeLinecap="round" />
      <path d="M30 76q70 52 140 14t140-14M30 76q140 92 280 0" fill="none" stroke="var(--night-soft)" strokeWidth="1.500" />
      {[[56, 92], [86, 102], [118, 104], [150, 98], [190, 82], [222, 72], [256, 68], [288, 71], [96, 111], [140, 121], [184, 122], [230, 114], [270, 98]].map(([x, y], index) => <g key={x}><path d={`M${x} ${y}v6`} stroke="var(--night-soft)" /><circle cx={x} cy={y + 10} r="4.500" fill={index % 3 ? 'var(--lit)' : 'var(--accent)'} className="twinkle" style={{ animationDelay: `${index * -0.5}s` }} /></g>)}
      <path d="M126 146h88v5h-88ZM146 151h5v19h-5ZM189 151h5v19h-5Z" fill="var(--accent-soft)" />
      <path d="M150 128h14l-3 18h-8ZM178 128h14l-3 18h-8Z" fill="#fff" opacity=".85" /><path d="M152 134h10l-2 12h-6ZM180 134h10l-2 12h-6Z" fill="var(--primary)" />
      <path d="M0 168h340v4H0Z" className="scene-stone" />
    </>
  ),
  // Balanza sobre los códigos.
  estudio: (
    <>
      <MoonAt x={134} y={2} size={72} />
      <path d="M170 26v104" stroke="var(--on-night)" strokeWidth="6" strokeLinecap="round" /><path d="M82 58q88-26 176 0" fill="none" stroke="var(--on-night)" strokeWidth="5" strokeLinecap="round" /><circle cx="170" cy="28" r="7" fill="var(--accent)" />
      <path d="M82 58 56 108M82 58l26 50M258 58l-26 50M258 58l26 50" stroke="var(--on-night)" strokeWidth="1.600" />
      <path d="M50 108h64q-4 20-32 20t-32-20ZM226 108h64q-4 20-32 20t-32-20Z" fill="var(--accent)" />
      <path d="M144 130h52l8 10h-68Z" fill="var(--on-night)" />
      <path d="M112 140h116v14H112Z" fill="var(--primary)" /><path d="M100 154h134v16H100Z" fill="var(--accent-soft)" /><path d="M124 140v14M116 154v16" stroke="var(--lit)" strokeWidth="4" />
      <path d="M0 169h340v3H0Z" className="scene-edge" />
    </>
  ),
  // Estante.
  cursos: (
    <>
      <path d="M10 6h320v166H10Z" className="scene-stone" /><path d="M20 16h300v66H20ZM20 94h300v68H20Z" className="scene-recess" />
      <Book x={28} y={28} width={20} height={54} fill="var(--primary)" /><Book x={50} y={22} width={14} height={60} fill="var(--accent-soft)" /><Book x={66} y={34} width={24} height={48} fill="var(--accent)" /><Book x={98} y={26} width={16} height={56} fill="var(--primary-soft)" tilt={-10} />
      <MoonAt x={150} y={24} size={56} /><path d="M160 82h36l-6-8h-24Z" fill="var(--accent)" />
      <Book x={226} y={24} width={18} height={58} fill="var(--accent)" /><Book x={246} y={32} width={26} height={50} fill="var(--primary)" /><Book x={274} y={20} width={14} height={62} fill="var(--on-night)" /><Book x={290} y={30} width={20} height={52} fill="var(--accent-soft)" />
      <path d="M34 146h70v16H34ZM42 132h58v14H42Z" fill="var(--accent-soft)" /><path d="M42 132h9v14h-9ZM34 146h9v16h-9Z" fill="var(--primary)" />
      <Book x={122} y={104} width={22} height={58} fill="var(--primary-soft)" /><Book x={146} y={110} width={16} height={52} fill="var(--primary)" /><Book x={164} y={100} width={20} height={62} fill="var(--accent)" /><Book x={186} y={108} width={26} height={54} fill="var(--on-night)" /><Book x={222} y={106} width={16} height={56} fill="var(--primary)" tilt={-11} />
      <path d="M276 162v-22" stroke="#6b9a63" strokeWidth="3" /><path d="M276 144q-22-2-22-22 22 0 22 22Zm0-6q20-2 22-24-22 2-22 24Z" fill="#7fb277" /><path d="M262 146h28l-4 16h-20Z" fill="var(--accent)" />
    </>
  ),
  // Papel, pluma y tintero.
  notas: (
    <>
      <MoonAt x={16} y={8} size={58} />
      <path d="m92 40 134-14 14 128-134 14Z" fill="#fffaf0" /><path d="m108 62 72-8M110 80l100-10M112 96l100-10M114 112l78-8" stroke="var(--night)" strokeWidth="3.500" strokeLinecap="round" opacity=".32" /><circle cx="206" cy="132" r="13" fill="var(--primary)" /><path d="m200 132 5 5 8-10" fill="none" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" />
      <path d="M312 16q-62 14-74 92l-8 28 12-24q56-14 70-96Z" fill="var(--accent)" /><path d="M306 24q-46 34-68 88l-8 26" fill="none" stroke="var(--on-night)" strokeWidth="2" />
      <path d="M268 136h42l6 34h-54ZM276 126h26v10h-26Z" className="scene-stone" /><path d="M276 126h26v3h-26Z" className="scene-edge" />
      <path d="M0 169h340v3H0Z" className="scene-edge" />
    </>
  ),
  // Macetas que van creciendo.
  habitos: (
    <>
      <MoonAt x={250} y={6} size={62} />
      {[[52, 16], [132, 42], [212, 74]].map(([x, height], index) => (
        <g key={x}>
          <path d={`M${x} 134v-${height}`} stroke="#79ab72" strokeWidth="4" strokeLinecap="round" />
          {Array.from({ length: index + 1 }, (_, leaf) => <path key={leaf} d={`M${x} ${130 - leaf * 24}q-26-2-28-24 26 0 28 24Zm0-6q26-2 28-24-26 0-28 24Z`} fill={leaf % 2 ? '#94c48b' : '#79ab72'} />)}
          {index === 2 && <g>{[0, 72, 144, 216, 288].map((angle) => <ellipse key={angle} cx={x} cy="44" rx="7" ry="12" fill="#f7b3c8" transform={`rotate(${angle} ${x} 56)`} />)}<circle cx={x} cy="56" r="6" fill="var(--lit)" /></g>}
          <path d={`M${x - 24} 134h48l-6 36h-36Z`} fill={index === 1 ? 'var(--primary)' : 'var(--accent)'} /><path d={`M${x - 27} 130h54v9h-54Z`} fill="var(--accent-soft)" />
        </g>
      ))}
      <path d="M0 169h340v3H0Z" className="scene-edge" />
    </>
  ),
  // Libro abierto del que salen estrellas.
  lectura: (
    <>
      <MoonAt x={128} y={0} size={84} />
      {[[70, 58, 5], [104, 34, 3.5], [246, 40, 4.5], [280, 66, 3.5], [214, 84, 3], [124, 82, 3]].map(([x, y, r], index) => <path key={x} d={`M${x} ${y - r * 2}l${r * 0.6} ${r * 1.4} ${r * 1.4} ${r * 0.6}-${r * 1.4} ${r * 0.6}-${r * 0.6} ${r * 1.4}-${r * 0.6}-${r * 1.4}-${r * 1.4}-${r * 0.6} ${r * 1.4}-${r * 0.6}Z`} fill="var(--lit)" className="twinkle" style={{ animationDelay: `${index * -0.7}s` }} />)}
      <path d="M40 152V104q66-22 130 6 64-28 130-6v48q-66-20-130 8-64-28-130-8Z" fill="var(--primary)" />
      <path d="M50 142V98q62-18 120 8v44q-58-26-120-8Z" fill="#fffaf0" /><path d="M290 142V98q-62-18-120 8v44q58-26 120-8Z" fill="var(--accent-soft)" />
      <path d="M66 108q44-8 88 10M66 121q44-8 88 10M186 118q44-18 88-10M186 131q44-18 88-10" fill="none" stroke="var(--night)" strokeWidth="3" strokeLinecap="round" opacity=".28" />
      <path d="M0 169h340v3H0Z" className="scene-edge" />
    </>
  ),
  // Frascos de color y pincel.
  ajustes: (
    <>
      <MoonAt x={28} y={8} size={66} lit={0.65} />
      {[[96, 'var(--primary)'], [158, 'var(--accent)'], [220, 'var(--lit)']].map(([x, fill]) => (
        <g key={x}><path d={`M${x} 104h50v58q0 8-8 8h-34q-8 0-8-8Z`} fill="#fff" opacity=".22" /><path d={`M${Number(x) + 4} 122q12-7 21 0t21 0v38q0 6-6 6h-30q-6 0-6-6Z`} fill={String(fill)} /><path d={`M${Number(x) - 3} 98h56v8h-56Z`} className="scene-stone" /></g>
      ))}
      <path d="m238 118 48-92" stroke="#d6a871" strokeWidth="7" strokeLinecap="round" /><path d="m234 126 12-24 8 4-10 23Z" fill="var(--on-night)" />
      <path d="M0 169h340v3H0Z" className="scene-edge" />
    </>
  ),
};

/** Ilustración propia de cada sección, pintada con los colores del tema. */
export default function SectionScene({ scene }: { scene: SceneId }) {
  return (
    <svg viewBox="0 0 340 172" className="section-scene" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <g className="layer-far">
        {STARS.map(([x, y], index) => <circle key={x} cx={x} cy={y} r={index % 3 ? 1 : 1.7} className="scene-star" style={{ animationDelay: `${index * -0.9}s` }} />)}
        <g className="scene-clouds"><path d="M20 52q2-14 17-13 7-13 21-7 16-3 17 11 12 1 11 9H20Z" /><path d="M236 34q2-10 13-9 6-10 16-5 12-2 13 8 9 1 8 6h-50Z" /></g>
      </g>
      <g className="layer-near">{SCENES[scene]}</g>
    </svg>
  );
}
