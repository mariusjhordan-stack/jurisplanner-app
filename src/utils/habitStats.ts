import type { Habit } from '../types';
import { addDays } from './deadlines';
import { getWeekdayIndex } from './dates';

export interface HabitScore { habit: Habit; done: number; possible: number; rate: number; streak: number; best: number }

/** Días que cuentan: desde que se empezó el hábito. Hoy solo suma cuando ya se cumplió. */
function count(habit: Habit, from: string, to: string, today: string) {
  const start = habit.completedDates.reduce((first, date) => (date < first ? date : first), today);
  const dates = new Set(habit.completedDates);
  let done = 0;
  let possible = 0;
  for (let date = from > start ? from : start; date <= to; date = addDays(date, 1)) {
    const completed = dates.has(date);
    if (completed) done += 1;
    if (completed || date !== today) possible += 1;
  }
  return { done, possible };
}

export function getBestStreak(completedDates: string[]): number {
  const dates = new Set(completedDates);
  let best = 0;
  for (const date of dates) {
    if (dates.has(addDays(date, -1))) continue;
    let length = 1;
    while (dates.has(addDays(date, length))) length += 1;
    best = Math.max(best, length);
  }
  return best;
}

const ratio = (done: number, possible: number) => (possible ? done / possible : 0);

export function getHabitStats(habits: Habit[], today: string, days: number, getStreak: (dates: string[]) => number) {
  const from = addDays(today, 1 - days);
  const scores: HabitScore[] = habits.map((habit) => {
    const { done, possible } = count(habit, from, today, today);
    return { habit, done, possible, rate: ratio(done, possible), streak: getStreak(habit.completedDates), best: getBestStreak(habit.completedDates) };
  });
  const total = (list: { done: number; possible: number }[]) => list.reduce((sum, item) => ({ done: sum.done + item.done, possible: sum.possible + item.possible }), { done: 0, possible: 0 });
  const current = total(scores);
  const previous = total(habits.map((habit) => count(habit, addDays(from, -days), addDays(from, -1), today)));

  // Ocho semanas dan una idea más justa de qué días cuestan más.
  const weekdays = Array.from({ length: 7 }, () => ({ done: 0, possible: 0 }));
  for (let offset = 0; offset < 56; offset += 1) {
    const date = addDays(today, -offset);
    const slot = weekdays[getWeekdayIndex(date)];
    const day = total(habits.map((habit) => count(habit, date, date, today)));
    slot.done += day.done;
    slot.possible += day.possible;
  }
  return {
    scores,
    done: current.done,
    rate: ratio(current.done, current.possible),
    /** Diferencia en puntos con el periodo anterior; null si aún no hay con qué comparar. */
    change: previous.possible ? Math.round((ratio(current.done, current.possible) - ratio(previous.done, previous.possible)) * 100) : null,
    best: Math.max(0, ...scores.map((score) => score.best)),
    weekdays: weekdays.map((day) => ({ ...day, rate: ratio(day.done, day.possible) })),
  };
}
