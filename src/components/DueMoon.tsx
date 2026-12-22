interface DueMoonProps {
  /** Días que faltan; negativo si la fecha ya pasó. */
  days?: number;
  /** Parte iluminada, de 0 a 1. Reemplaza el cálculo por días. */
  lit?: number;
  size?: number;
  className?: string;
}

/** La luna se llena a medida que se acerca la fecha límite: llena = hoy. */
export default function DueMoon({ days = 0, lit: litOverride, size = 28, className = '' }: DueMoonProps) {
  const lit = litOverride !== undefined ? Math.min(1, Math.max(0, litOverride)) : days <= 0 ? 1 : Math.max(0.08, 1 - days / 15);
  const radius = 14;
  const terminator = radius * Math.abs(1 - 2 * lit);
  return (
    <svg
      width={size}
      height={size}
      viewBox="-16 -16 32 32"
      aria-hidden="true"
      className={`due-moon shrink-0 ${days < 0 ? 'is-late' : ''} ${className}`}
    >
      <circle r={radius} className="due-moon-shade" />
      <path
        d={`M0 ${-radius}A${radius} ${radius} 0 0 1 0 ${radius}A${terminator} ${radius} 0 0 ${lit < 0.5 ? 0 : 1} 0 ${-radius}Z`}
        className="due-moon-light"
        transform="rotate(-18)"
      />
      {size >= 60 && lit > 0.7 && (
        <g className="due-moon-craters">
          <circle cx="5" cy="-5" r="2.4" />
          <circle cx="8" cy="3" r="1.4" />
          <circle cx="3" cy="7" r="1.9" />
        </g>
      )}
    </svg>
  );
}
