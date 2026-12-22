import type { Habit } from '../types';
import { formatDateLong, getDayShort, getWeekDates } from '../utils/dates';
import DueMoon from './DueMoon';

/** Una luna por día de la semana: se llena según los hábitos cumplidos. */
export default function HabitWeek({ habits, today }: { habits: Habit[]; today: string }) {
  const done = habits.filter((habit) => habit.completedDates.includes(today)).length;
  const allDone = done === habits.length;
  return (
    <section>
      <h2 className="text-2xl sm:text-3xl">{allDone ? 'Luna llena por hoy' : `Hoy llevas ${done} de ${habits.length}`}</h2>
      <p className="outlook-soft mt-1 text-sm">
        {allDone ? 'Cumpliste todos tus hábitos.' : 'Cada hábito que completas llena un poco más la luna de hoy.'}
      </p>
      <ul className="mt-6 grid grid-cols-7 gap-1">
        {getWeekDates(today).map((date) => {
          const count = habits.filter((habit) => habit.completedDates.includes(date)).length;
          return (
            <li
              key={date}
              className={`flex flex-col items-center gap-2 ${date > today ? 'opacity-45' : ''}`}
              aria-label={`${formatDateLong(date)}: ${count} de ${habits.length} hábitos`}
              aria-current={date === today ? 'date' : undefined}
            >
              <DueMoon lit={count / habits.length} size={48} className="habit-moon" />
              <span className={`text-xs ${date === today ? 'font-semibold' : 'outlook-soft'}`}>
                {date === today ? 'hoy' : getDayShort(date)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
