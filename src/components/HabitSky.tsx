import type { Habit } from '../types';
import { formatDateShort } from '../utils/dates';
import DueMoon from './DueMoon';

const DAY = 86_400_000;

/** Cuatro semanas de hábitos: cada luna se llena con lo que se cumplió ese día. */
export default function HabitSky({ habits, today, streak }: { habits: Habit[]; today: string; streak: number }) {
  const base = Date.parse(`${today}T12:00:00Z`);
  const days = Array.from({ length: 28 }, (_, index) => {
    const date = new Date(base - (27 - index) * DAY).toISOString().slice(0, 10);
    const done = habits.filter((habit) => habit.completedDates.includes(date)).length;
    return { date, done };
  });
  const total = days.filter((day) => day.done > 0).length;
  return (
    <section className="card night-panel habit-sky">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl">Racha actual</h2>
          <p className="outlook-soft mt-1 text-sm">{total === 1 ? '1 día con luz' : `${total} días con luz`} en cuatro semanas</p>
        </div>
        <p className="flex items-baseline gap-2"><span className="font-serif text-6xl leading-none">{streak}</span><span className="text-sm">{streak === 1 ? 'día' : 'días'}</span></p>
      </div>
      <ol className="habit-sky-grid" aria-label="Hábitos de las últimas cuatro semanas">
        {days.map(({ date, done }) => (
          <li key={date} title={`${formatDateShort(date)}: ${done} de ${habits.length}`} className={date === today ? 'is-today' : ''}>
            <DueMoon lit={done / habits.length} size={26} />
            <span className="sr-only">{formatDateShort(date)}: {done} de {habits.length}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
