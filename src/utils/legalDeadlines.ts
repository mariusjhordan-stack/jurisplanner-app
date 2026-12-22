import { addDays } from './deadlines';

const FIXED_HOLIDAYS: Record<string, string> = {
  '01-01': 'Año Nuevo',
  '05-01': 'Día del Trabajo',
  '06-07': 'Batalla de Arica y Día de la Bandera',
  '06-29': 'San Pedro y San Pablo',
  '07-23': 'Día de la Fuerza Aérea',
  '07-28': 'Fiestas Patrias',
  '07-29': 'Fiestas Patrias',
  '08-06': 'Batalla de Junín',
  '08-30': 'Santa Rosa de Lima',
  '10-08': 'Combate de Angamos',
  '11-01': 'Todos los Santos',
  '12-08': 'Inmaculada Concepción',
  '12-09': 'Batalla de Ayacucho',
  '12-25': 'Navidad',
};

function getEasterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Nombre del feriado nacional de esa fecha, si lo es. */
export function getHoliday(date: string): string | null {
  const fixed = FIXED_HOLIDAYS[date.slice(5)];
  if (fixed) return fixed;
  const easter = getEasterSunday(Number(date.slice(0, 4)));
  if (date === addDays(easter, -3)) return 'Jueves Santo';
  if (date === addDays(easter, -2)) return 'Viernes Santo';
  return null;
}

/** Motivo por el que un día no es hábil, o null si lo es. */
export function getNonWorkingReason(date: string, extraDays: readonly string[]): string | null {
  const holiday = getHoliday(date);
  if (holiday) return holiday;
  if (extraDays.includes(date)) return 'Día inhábil añadido';
  const weekday = new Date(`${date}T12:00:00`).getDay();
  if (weekday === 6) return 'Sábado';
  if (weekday === 0) return 'Domingo';
  return null;
}

export interface DeadlineResult {
  date: string;
  skipped: { date: string; reason: string }[];
}

/** El cómputo empieza el día siguiente al de la notificación. */
export function calculateLegalDeadline(
  notified: string,
  amount: number,
  mode: 'habiles' | 'calendario',
  extraDays: readonly string[],
): DeadlineResult {
  const skipped: DeadlineResult['skipped'] = [];
  let date = notified;
  let counted = 0;
  while (counted < amount) {
    date = addDays(date, 1);
    const reason = getNonWorkingReason(date, extraDays);
    if (mode === 'habiles' && reason) skipped.push({ date, reason });
    else counted += 1;
  }
  // Un plazo en días calendario que termina en día inhábil pasa al siguiente hábil.
  for (let reason = getNonWorkingReason(date, extraDays); reason; reason = getNonWorkingReason(date, extraDays)) {
    skipped.push({ date, reason });
    date = addDays(date, 1);
  }
  return { date, skipped };
}
