import type { Task } from '../types';

export const REPEAT_OPTIONS: [NonNullable<Task['repeat']>, string][] = [
  ['diaria', 'Cada día'], ['semanal', 'Cada semana'], ['quincenal', 'Cada 2 semanas'], ['mensual', 'Cada mes'],
];

const STEP_DAYS = { diaria: 1, semanal: 7, quincenal: 14 } as const;

export function getRepeatLabel(repeat: Task['repeat']): string {
  return REPEAT_OPTIONS.find(([value]) => value === repeat)?.[1] ?? '';
}

/** La siguiente fecha que toca. Si la tarea venía atrasada, salta las que ya pasaron. */
export function getNextDate(date: string, repeat: NonNullable<Task['repeat']>, today: string): string {
  const [year, month, day] = date.split('-').map(Number);
  for (let step = 1; ; step += 1) {
    const next = repeat === 'mensual'
      // Un 31 pasa al último día de los meses más cortos.
      ? new Date(Date.UTC(year, month - 1 + step, Math.min(day, new Date(Date.UTC(year, month + step, 0)).getUTCDate())))
      : new Date(Date.UTC(year, month - 1, day + step * STEP_DAYS[repeat]));
    const value = next.toISOString().slice(0, 10);
    if (value >= today) return value;
  }
}

/** Al completar una tarea que se repite aparece la siguiente; al desmarcarla, se retira. */
export function toggleRepeating(tasks: Task[], id: string, newId: string, today: string): Task[] {
  const task = tasks.find((item) => item.id === id);
  const toggled = tasks.map((item) => item.id === id ? { ...item, completed: !item.completed } : item);
  if (!task) return tasks;
  if (task.completed) return toggled.filter((item) => item.previousId !== id || item.completed);
  if (!task.dueDate || !getRepeatLabel(task.repeat) || tasks.some((item) => item.previousId === id)) return toggled;
  return [...toggled, { ...task, id: newId, previousId: id, completed: false, dueDate: getNextDate(task.dueDate, task.repeat!, today), createdAt: new Date().toISOString() }];
}
