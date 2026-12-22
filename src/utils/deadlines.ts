import type { AppState, Evaluation, Task } from '../types';
import { formatDate } from './dates';
import { getGradeCourses, type GradeCourse } from './gradebook';

const DAY_MS = 24 * 60 * 60 * 1000;
const PRIORITY_ORDER: Record<Task['priority'], number> = { alta: 0, media: 1, baja: 2 };

export type Deadline =
  | { kind: 'task'; id: string; title: string; date: string; task: Task }
  | { kind: 'evaluation'; id: string; title: string; date: string; evaluation: Evaluation; course: GradeCourse };

export function getDaysUntil(date: string, today: string): number {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
}

export function addDays(date: string, amount: number): string {
  const next = new Date(`${date}T12:00:00`);
  next.setDate(next.getDate() + amount);
  return formatDate(next);
}

export function getDueLabel(days: number): string {
  if (days < -1) return `Hace ${-days} días`;
  if (days === -1) return 'Ayer';
  if (days === 0) return 'Hoy';
  if (days === 1) return 'Mañana';
  return `En ${days} días`;
}

export function compareTasksByDueDate(a: Task, b: Task): number {
  if (a.dueDate !== b.dueDate) {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  }
  return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
}

/** Tareas pendientes (también las atrasadas) y evaluaciones sin nota que aún no han pasado. */
export function getDeadlines(state: AppState, today: string): Deadline[] {
  const courses = new Map(
    getGradeCourses(state.tags, state.settings.selectedCiclo).map((course) => [course.id, course]),
  );
  const tasks = state.tasks
    .filter((task) => !task.completed && task.dueDate)
    .sort(compareTasksByDueDate)
    .map((task): Deadline => ({ kind: 'task', id: task.id, title: task.title, date: task.dueDate!, task }));
  const evaluations = state.evaluations.flatMap((evaluation): Deadline[] => {
    const course = courses.get(evaluation.courseId);
    if (!course || !evaluation.date || evaluation.grade !== null || evaluation.date < today) return [];
    return [{ kind: 'evaluation', id: evaluation.id, title: evaluation.name, date: evaluation.date, evaluation, course }];
  });
  return [...tasks, ...evaluations].sort((a, b) => a.date.localeCompare(b.date));
}

export const DEADLINE_GROUPS = [
  { id: 'late', title: 'Atrasadas', matches: (days: number | null) => days !== null && days < 0 },
  { id: 'today', title: 'Hoy', matches: (days: number | null) => days === 0 },
  { id: 'tomorrow', title: 'Mañana', matches: (days: number | null) => days === 1 },
  { id: 'week', title: 'Próximos 7 días', matches: (days: number | null) => days !== null && days > 1 && days <= 7 },
  { id: 'later', title: 'Más adelante', matches: (days: number | null) => days !== null && days > 7 },
  { id: 'none', title: 'Sin fecha', matches: (days: number | null) => days === null },
] as const;

export function getQuickDates(today: string): { label: string; date: string }[] {
  const weekday = new Date(`${today}T12:00:00`).getDay();
  const untilNext = (target: number) => ((target - weekday + 7) % 7) || 7;
  const options = [
    { label: 'Hoy', date: today },
    { label: 'Mañana', date: addDays(today, 1) },
    { label: 'El viernes', date: addDays(today, untilNext(5)) },
    { label: 'El lunes', date: addDays(today, untilNext(1)) },
    { label: 'En dos semanas', date: addDays(today, 14) },
  ];
  return options.filter((option, index) => options.findIndex((item) => item.date === option.date) === index);
}
