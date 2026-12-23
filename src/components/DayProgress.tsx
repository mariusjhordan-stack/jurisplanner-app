import { useState } from 'react';
import type { AppState } from '../types';
import { addDays } from '../utils/deadlines';
import { formatDateLong, getDayShort } from '../utils/dates';
import DueMoon from './DueMoon';

/** Los últimos siete días. Al tocar uno se ve qué se hizo ese día. */
export default function DayProgress({ state, today, focusSessions, onOpenWeek }: { state: AppState; today: string; focusSessions: number; onOpenWeek: () => void }) {
  const [picked, setPicked] = useState(today);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(today, index - 6);
    const tasks = state.tasks.filter((task) => task.dueDate === date);
    const done = [...tasks.filter((task) => task.completed).map((task) => task.title), ...state.habits.filter((habit) => habit.completedDates.includes(date)).map((habit) => habit.name)];
    return { date, tasks: tasks.length, tasksDone: tasks.filter((task) => task.completed).length, habitsDone: state.habits.filter((habit) => habit.completedDates.includes(date)).length, done, total: tasks.length + state.habits.length };
  });
  const day = days.find((item) => item.date === picked) ?? days[6];
  const isToday = day.date === today;

  return (
    <section className="card sm:!p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-2xl text-ink">Tu progreso</h2>
        <button type="button" className="min-h-10 text-sm font-medium text-primary" onClick={onOpenWeek}>Ver semana</button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2" role="group" aria-label="Elige un día">
        {days.map((item) => (
          <button key={item.date} type="button" className="day-pick" aria-pressed={item.date === day.date} onClick={() => setPicked(item.date)} aria-label={`${formatDateLong(item.date)}: ${item.done.length} de ${item.total} hechos`}>
            <span className="text-xs font-medium">{item.date === today ? 'hoy' : getDayShort(item.date)}</span>
            <DueMoon lit={item.total ? item.done.length / item.total : 0} size={44} className="habit-moon" />
            <span className="text-xs tabular-nums">{item.total ? `${item.done.length}/${item.total}` : 'libre'}</span>
          </button>
        ))}
      </div>
      <div key={day.date} className="day-detail" aria-live="polite">
        <h3 className="text-lg text-ink first-letter:uppercase">{isToday ? 'Tu día hasta ahora' : formatDateLong(day.date)}</h3>
        <dl className="stat-list mt-3">
          <div><dt>Tareas</dt><dd>{day.tasks ? `${day.tasksDone} de ${day.tasks}` : 'Ninguna'}</dd></div>
          {state.habits.length > 0 && <div><dt>Hábitos</dt><dd>{day.habitsDone} de {state.habits.length}</dd></div>}
          {isToday && <div><dt>Sesiones de enfoque</dt><dd>{focusSessions}</dd></div>}
        </dl>
        <p className="mt-3 break-words text-sm leading-relaxed text-muted">{day.done.length ? `Hiciste: ${day.done.slice(0, 6).join(', ')}${day.done.length > 6 ? ` y ${day.done.length - 6} más` : ''}.` : isToday ? 'Lo que completes hoy aparecerá aquí.' : 'No quedó nada marcado ese día.'}</p>
      </div>
    </section>
  );
}
