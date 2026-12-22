import type { Flashcard } from '../types';
import { addDays, getDaysUntil } from './deadlines';

const BOX_INTERVALS = [0, 1, 3, 7, 16];
export const MASTERED_BOX = BOX_INTERVALS.length - 1;

/** Reparte los temas entre hoy y la víspera del examen, en orden. */
export function spreadTopics(count: number, today: string, examDate: string): string[] {
  const available = Math.max(1, getDaysUntil(examDate, today));
  return Array.from({ length: count }, (_, index) => (
    addDays(today, count <= available
      ? Math.floor((index * available) / count)
      : Math.min(available - 1, Math.floor((index * available) / count)))
  ));
}

export function reviewCard(card: Flashcard, knew: boolean, today: string): Flashcard {
  const box = knew ? Math.min(MASTERED_BOX, card.box + 1) : 0;
  return { ...card, box, due: addDays(today, Math.max(1, BOX_INTERVALS[box])) };
}
