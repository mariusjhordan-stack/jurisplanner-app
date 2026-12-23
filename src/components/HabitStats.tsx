import { useState, type CSSProperties } from 'react';
import type { Habit } from '../types';
import { getStreakCount } from '../utils/dates';
import { getHabitStats } from '../utils/habitStats';
import DueMoon from './DueMoon';

const DAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const percent = (value: number) => `${Math.round(value * 100)} %`;
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Cómo van los hábitos: cumplimiento, rachas y qué días cuestan más. */
export default function HabitStats({ habits, today }: { habits: Habit[]; today: string }) {
  const [days, setDays] = useState(7);
  const stats = getHabitStats(habits, today, days, getStreakCount);
  if (!habits.some((habit) => habit.completedDates.length)) return null;
  const top = Math.max(...stats.weekdays.map((day) => day.rate));
  const bestDay = stats.weekdays.findIndex((day) => day.rate === top);
  const known = stats.weekdays.filter((day) => day.possible).length;

  return (
    <section className="card mt-5 sm:!p-7" aria-labelledby="stats-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="stats-title" className="text-2xl text-ink">Cómo vas</h2>
        <div className="flex gap-2" role="group" aria-label="Periodo">
          {[7, 28].map((value) => <button key={value} type="button" className="choice" aria-pressed={days === value} onClick={() => setDays(value)}>{value} días</button>)}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-10 gap-y-5">
        <div className="flex items-center gap-4">
          <DueMoon lit={stats.rate} size={84} />
          <p>
            <span className="block font-serif text-5xl leading-none text-ink">{percent(stats.rate)}</span>
            <span className="mt-1 block text-sm text-muted">de lo que te propusiste</span>
          </p>
        </div>
        <dl className="stat-list">
          <div><dt>Veces cumplidas</dt><dd>{stats.done}</dd></div>
          <div><dt>Tu mejor racha</dt><dd>{plural(stats.best, 'día', 'días')}</dd></div>
          {stats.change !== null && <div><dt>Frente a los {days} días anteriores</dt><dd>{stats.change === 0 ? 'Igual' : `${stats.change > 0 ? '+' : '−'}${plural(Math.abs(stats.change), 'punto', 'puntos')}`}</dd></div>}
        </dl>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          <h3 className="mb-4 text-lg text-ink">Hábito por hábito</h3>
          <ul key={days} className="space-y-4">
            {stats.scores.map(({ habit, done, possible, rate, streak, best }, index) => (
              <li key={habit.id}>
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="min-w-0 break-words font-medium text-ink">{habit.name}</span>
                  <span className="shrink-0 tabular-nums text-ink">{possible ? `${done} de ${possible}` : 'Sin empezar'}</span>
                </div>
                <div className="stat-track"><i style={{ width: percent(rate).replace(' ', ''), '--turn': index } as CSSProperties} /></div>
                {best > 0 && <p className="mt-1 text-sm text-muted">{streak > 0 ? `Racha de ${plural(streak, 'día', 'días')}` : 'Sin racha ahora'}{best > streak ? `, la mejor fue de ${best}` : ''}</p>}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-lg text-ink">Tus días de la semana</h3>
          <p className="mt-1 text-sm text-muted">{top > 0 && known === 7 ? `El ${DAYS[bestDay]} es cuando mejor te va.` : 'Se completará con más días registrados.'} Últimas 8 semanas.</p>
          <ol className="stat-columns">
            {stats.weekdays.map((day, index) => (
              <li key={DAYS[index]} title={`${DAYS[index]}: ${day.done} de ${day.possible}`}>
                <span className="stat-value">{day.possible ? percent(day.rate) : '–'}</span>
                <span className="stat-column" aria-hidden="true"><i style={{ height: `${Math.max(day.possible ? 3 : 0, day.rate * 100)}%`, '--turn': index } as CSSProperties} data-best={(known === 7 && index === bestDay) || undefined} /></span>
                <span className="text-sm text-ink"><span aria-hidden="true">{DAYS[index].slice(0, 3)}</span><span className="sr-only">{DAYS[index]}</span></span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
