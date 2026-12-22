import { createBackup } from '../store/storage';
import type { AppState } from '../types';
import { getToday } from './dates';

const LAST_KEY = 'jurisplanner-last-backup';
const SNOOZE_KEY = 'jurisplanner-backup-snooze';
const DAY = 86_400_000;

export const getLastBackup = () => localStorage.getItem(LAST_KEY);
export const snoozeBackup = () => localStorage.setItem(SNOOZE_KEY, getToday());

const daysSince = (date: string | null) => (date ? (Date.parse(getToday()) - Date.parse(date)) / DAY : Infinity);

/** Hay bastante guardado y pasaron dos semanas sin copia. Al posponer, vuelve en una semana. */
export function needsBackup(state: AppState): boolean {
  const saved = state.tasks.length + state.events.length + state.evaluations.length + state.studyNotes.length + state.flashcards.length + state.cases.length;
  return saved >= 10 && daysSince(getLastBackup()) >= 14 && daysSince(localStorage.getItem(SNOOZE_KEY)) >= 7;
}

export function downloadBackup(state: AppState): void {
  const url = URL.createObjectURL(new Blob([createBackup(state)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `jurisplanner-copia-${getToday()}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
  localStorage.setItem(LAST_KEY, getToday());
}

/** Algunos navegadores solo dejan compartir texto: ahí la copia viaja como .txt. */
function getShareFile(contents: string): File | null {
  const name = `jurisplanner-copia-${getToday()}`;
  return [new File([contents], `${name}.json`, { type: 'application/json' }), new File([contents], `${name}.txt`, { type: 'text/plain' })]
    .find((file) => navigator.canShare?.({ files: [file] })) ?? null;
}

export const canShareBackup = () => getShareFile('{}') !== null;

/** Devuelve false si la persona cierra el menú sin enviar nada. */
export async function shareBackup(state: AppState): Promise<boolean> {
  const file = getShareFile(createBackup(state));
  if (!file) throw new Error('Este navegador no permite compartir archivos.');
  try {
    await navigator.share({ files: [file] });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return false;
    throw error;
  }
  localStorage.setItem(LAST_KEY, getToday());
  return true;
}
