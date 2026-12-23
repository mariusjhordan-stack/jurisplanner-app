interface TurntableProps {
  spinning: boolean;
  /** Con disco puesto, el brazo descansa sobre él. */
  loaded: boolean;
  title?: string;
  cover?: string;
}

/** Tocadiscos visto desde arriba. */
export default function Turntable({ spinning, loaded, title, cover }: TurntableProps) {
  return (
    <svg viewBox="0 0 440 330" className="turntable" role="img" aria-label={spinning ? `Sonando ${title ?? ''}` : 'Tocadiscos en pausa'}>
      <defs>
        <linearGradient id="deck" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="color-mix(in srgb, var(--lit) 72%, #8a5a34)" />
          <stop offset="1" stopColor="color-mix(in srgb, var(--lit) 40%, #6b4023)" />
        </linearGradient>
        <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8f8b93" /><stop offset=".45" stopColor="#f7f5f8" /><stop offset="1" stopColor="#a5a1aa" />
        </linearGradient>
        <clipPath id="label"><circle cx="166" cy="157" r="52" /></clipPath>
      </defs>
      <rect x="10" y="22" width="420" height="300" rx="26" fill="#00000040" />
      <rect x="10" y="10" width="420" height="300" rx="26" fill="url(#deck)" />
      <rect x="22" y="22" width="396" height="276" rx="18" fill="none" stroke="#fff" strokeOpacity=".28" />
      <circle cx="166" cy="160" r="131" fill="#00000038" />
      <circle cx="166" cy="157" r="129" fill="#2a262d" />
      <circle cx="166" cy="157" r="125" fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="2" strokeDasharray="2 6" />
      <g className={loaded ? 'deck-record is-loaded' : 'deck-record'}>
        <g className={`vinyl-record ${spinning ? 'is-spinning' : ''}`}>
          <circle cx="166" cy="157" r="118" fill="#141116" />
          {[108, 98, 88, 78, 68, 58].map((radius) => <circle key={radius} cx="166" cy="157" r={radius} fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth="1.5" />)}
          <path d="M166 157 96 62a118 118 0 0 1 56-22ZM166 157l70 95a118 118 0 0 1-56 22Z" fill="#fff" fillOpacity=".1" />
          <circle cx="166" cy="157" r="44" fill="var(--primary-soft)" />
          <circle cx="166" cy="157" r="37" fill="none" stroke="var(--primary)" strokeOpacity=".45" />
          <path d="M172 134a24 24 0 1 0 17 38 20 20 0 0 1-17-38Z" fill="var(--primary)" />
          {cover && <image key={cover} className="deck-cover" href={cover} x="114" y="105" width="104" height="104" preserveAspectRatio="xMidYMid slice" clipPath="url(#label)" />}
          <circle cx="166" cy="157" r="4" fill="#141116" />
        </g>
      </g>
      <circle cx="366" cy="74" r="32" fill="#00000030" /><circle cx="366" cy="71" r="31" fill="url(#metal)" /><circle cx="366" cy="71" r="15" fill="#77727c" />
      <g className={`tonearm ${loaded ? 'is-on' : ''}`}>
        <rect x="361" y="32" width="10" height="30" rx="4" fill="#5a555f" />
        <path d="M366 71V196q0 16-13 27l-13 11" fill="none" stroke="#00000035" strokeWidth="8" transform="translate(4 5)" />
        <path d="M366 71V196q0 16-13 27l-13 11" fill="none" stroke="url(#metal)" strokeWidth="7" strokeLinecap="round" />
        <path d="m346 219 11 13-20 19-12-14Z" fill="#38333c" />
      </g>
      <circle cx="372" cy="272" r="13" fill="url(#metal)" /><path d="M372 261v9" stroke="#38333c" strokeWidth="3" strokeLinecap="round" />
      <circle cx="334" cy="277" r="5" className={spinning ? 'deck-light is-on' : 'deck-light'} />
    </svg>
  );
}
