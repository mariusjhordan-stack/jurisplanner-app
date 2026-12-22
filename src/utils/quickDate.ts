import { getWeekday } from './schedule';

const WEEKDAYS: Record<string, number> = { lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6, domingo: 7 };
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const LEAD = String.raw`(?:^|\s+)(?:para\s+)?`;

function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Fecha válida; sin año, la próxima vez que caiga. */
function calendarDate(day: number, month: number, year: number | null, today: string): string | null {
  const build = (value: number) => {
    const date = new Date(Date.UTC(value, month - 1, day, 12));
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date.toISOString().slice(0, 10) : null;
  };
  if (year !== null) return build(year < 100 ? 2000 + year : year);
  const thisYear = build(Number(today.slice(0, 4)));
  return thisYear && thisYear >= today ? thisYear : build(Number(today.slice(0, 4)) + 1);
}

/** Entiende una fecha al final: «informe viernes», «leer mañana», «ensayo 15/03», «repaso en 3 días». */
export function parseQuickDate(text: string, today: string): { title: string; date: string } | null {
  const source = text.trim().normalize('NFC');
  // Cada letra pierde su tilde sin cambiar de posición.
  const plain = [...source].map((letter) => letter.normalize('NFD')[0].toLowerCase()).join('');
  const rules: [string, (match: string[]) => string | null][] = [
    ['pasado\\s+manana', () => addDays(today, 2)],
    ['manana', () => addDays(today, 1)],
    ['hoy', () => today],
    ['(?:el\\s+|este\\s+|el\\s+proximo\\s+|proximo\\s+)?(lunes|martes|miercoles|jueves|viernes|sabado|domingo)', ([, name]) => addDays(today, ((WEEKDAYS[name] - getWeekday(today) + 6) % 7) + 1)],
    ['en\\s+(\\d{1,3})\\s+(dia|semana)s?', ([, amount, unit]) => addDays(today, Number(amount) * (unit === 'semana' ? 7 : 1))],
    ['(?:el\\s+)?(\\d{1,2})[/-](\\d{1,2})(?:[/-](\\d{4}|\\d{2}))?', ([, day, month, year]) => calendarDate(Number(day), Number(month), year ? Number(year) : null, today)],
    [`(?:el\\s+)?(\\d{1,2})\\s+de\\s+(${MONTHS.join('|')})`, ([, day, month]) => calendarDate(Number(day), MONTHS.indexOf(month) + 1, null, today)],
  ];
  for (const [pattern, resolve] of rules) {
    const match = new RegExp(`${LEAD}${pattern}$`).exec(plain);
    if (!match) continue;
    const title = [...source].slice(0, [...plain.slice(0, match.index)].length).join('').replace(/[\s,;:]+$/, '');
    // «estudiar por la mañana» habla de la hora, no del día siguiente.
    if (!title || (pattern === 'manana' && /\b(la|una|cada)$/.test(plain.slice(0, match.index)))) return null;
    const date = resolve(match);
    return date ? { title, date } : null;
  }
  return null;
}
