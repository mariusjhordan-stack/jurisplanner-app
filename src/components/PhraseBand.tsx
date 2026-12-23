import { useEffect, useRef, useState } from 'react';

const STARS: [number, number, number][] = [[100, 150, 4], [62, 118, 2.5], [28, 82, 3], [30, 44, 2.5], [60, 24, 3.5], [88, 38, 2.5], [100, 60, 3], [114, 36, 2.5], [142, 24, 3.5], [171, 45, 2.5], [172, 82, 3], [138, 118, 2.5]];
const LINE = `M${STARS.map(([x, y]) => `${x} ${y}`).join('L')}Z`;

/** La frase del día junto a una constelación que se traza la primera vez que se ve. */
export default function PhraseBand({ phrase, onEdit }: { phrase: string; onEdit: () => void }) {
  const box = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!box.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      observer.disconnect();
    }, { threshold: 0.4 });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={box} className={`card night-panel phrase-band ${seen ? 'is-seen' : ''}`}>
      <div className="phrase-text">
        <p className="font-serif italic">{phrase ? `«${phrase}»` : 'Guarda aquí una frase que te haga bien.'}</p>
        <button type="button" className="btn-night" onClick={onEdit}>{phrase ? 'Editar frases' : 'Escribir mi frase'}</button>
      </div>
      <svg viewBox="0 0 200 170" className="constellation" aria-hidden="true">
        <path d={LINE} pathLength={100} />
        {STARS.map(([x, y, size], index) => <circle key={index} cx={x} cy={y} r={size} style={{ animationDelay: `${index * 0.11}s, ${2 + index * 0.4}s` }} />)}
      </svg>
    </section>
  );
}
