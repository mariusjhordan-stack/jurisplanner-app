import type { Deadline } from '../utils/deadlines';
import { addDays, getDaysUntil, getDueLabel } from '../utils/deadlines';
import { formatDateLong, getDayNumber, getDayShort } from '../utils/dates';
import DueMoon from './DueMoon';

interface DeadlineOutlookProps {
  deadlines: Deadline[];
  today: string;
  selectedDay: string | null;
  onSelectDay: (date: string | null) => void;
}

export default function DeadlineOutlook({ deadlines, today, selectedDay, onSelectDay }: DeadlineOutlookProps) {
  const next = deadlines.find((deadline) => deadline.date >= today);
  const lateCount = deadlines.filter((deadline) => deadline.date < today).length;
  const nextDays = next ? getDaysUntil(next.date, today) : 14;
  const days = Array.from({ length: 14 }, (_, index) => addDays(today, index));

  return (
    <section aria-label="Tus próximas dos semanas">
      <div className="flex items-center gap-5 sm:gap-7">
        <DueMoon days={nextDays} size={96} className="outlook-moon" />
        <div className="min-w-0 flex-1">
          <p className="outlook-soft text-sm">
            {next ? `${getDueLabel(nextDays)}, ${formatDateLong(next.date)}` : 'Cielo despejado'}
          </p>
          <h2 className="mt-1 break-words text-2xl leading-tight sm:text-3xl">
            {next ? next.title : 'No tienes fechas próximas'}
          </h2>
          {lateCount > 0 && (
            <p className="outlook-late mt-2 text-sm font-medium">
              {lateCount === 1 ? 'Tienes 1 tarea atrasada' : `Tienes ${lateCount} tareas atrasadas`}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-7 gap-1 md:grid-cols-14">
        {days.map((date) => {
          const count = deadlines.filter((deadline) => deadline.date === date).length;
          const selected = selectedDay === date;
          return (
            <button
              key={date}
              type="button"
              className="outlook-day"
              aria-pressed={selected}
              aria-label={`${formatDateLong(date)}: ${count === 0 ? 'sin plazos' : count === 1 ? '1 plazo' : `${count} plazos`}`}
              onClick={() => onSelectDay(selected ? null : date)}
            >
              <span className="outlook-soft text-xs">{date === today ? 'hoy' : getDayShort(date)}</span>
              <span className="text-base font-semibold tabular-nums">{getDayNumber(date)}</span>
              <span className="flex h-1.5 gap-1" aria-hidden="true">
                {Array.from({ length: Math.min(count, 3) }, (_, index) => <i key={index} className="outlook-dot" />)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
