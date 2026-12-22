import { useRef, useState } from 'react';
import { Download, Send, Upload } from 'lucide-react';
import { useApp, useAppActions } from '../context/AppContext';
import { canShareBackup } from '../utils/backup';
import { parseBackup } from '../store/storage';
import type { AppState } from '../types';
import { formatDateShort, getToday } from '../utils/dates';

const count = (total: number, one: string, many: string) => `${total} ${total === 1 ? one : many}`;

function describe(state: AppState): string[] {
  return [
    count(state.tags.filter((tag) => !tag.isPersonal).length, 'curso', 'cursos'),
    count(state.tasks.length, 'tarea', 'tareas'),
    count(state.events.length, 'evento', 'eventos'),
    count(state.evaluations.length, 'evaluación', 'evaluaciones'),
    count(state.studyNotes.length, 'apunte', 'apuntes'),
    count(state.flashcards.length, 'tarjeta', 'tarjetas'),
    count(state.habits.length, 'hábito', 'hábitos'),
  ];
}

export default function DataCard({ onExport, onShare, lastBackup, message, inCloud }: { onExport: () => void; onShare: () => void; lastBackup: string | null; message: string; inCloud: boolean }) {
  const { state } = useApp();
  const { replaceAppData } = useAppActions();
  const input = useRef<HTMLInputElement>(null);
  const [incoming, setIncoming] = useState<AppState | null>(null);
  const [note, setNote] = useState('');

  const read = async (file?: File) => {
    if (!file) return;
    setNote('');
    try {
      setIncoming(parseBackup(JSON.parse(await file.text())));
    } catch (error) {
      setIncoming(null);
      setNote(error instanceof SyntaxError ? 'Ese archivo no es una copia de JurisPlanner.' : error instanceof Error ? error.message : 'No se pudo leer la copia.');
    } finally {
      if (input.current) input.current.value = '';
    }
  };

  const replace = async () => {
    if (!incoming) return;
    try {
      await replaceAppData({ ...incoming, onboardingDone: true });
      setNote('Copia importada.');
      setIncoming(null);
    } catch (error) {
      setNote(error instanceof Error ? error.message : 'No se pudo importar la copia.');
    }
  };

  return (
    <section className="card mb-8 sm:!p-6" aria-labelledby="data-title">
      <h2 id="data-title" className="text-2xl text-ink">Tus datos</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        {inCloud ? 'Se guardan en este dispositivo y en tu cuenta de la nube.' : 'Se guardan solo en este navegador: nadie más los ve. Si borras los datos del navegador se pierden, así que descarga una copia de vez en cuando.'}
      </p>
      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Lo que tienes guardado">
        {describe(state).map((text) => <li key={text} className="rounded-xl bg-soft px-3 py-1.5 text-sm text-ink">{text}</li>)}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary inline-flex items-center gap-2 text-sm" onClick={onExport}><Download size={16} aria-hidden="true" /> Descargar copia</button>
        {canShareBackup() && <button type="button" className="btn-secondary inline-flex items-center gap-2 text-sm" onClick={onShare}><Send size={16} aria-hidden="true" /> Enviar a otro dispositivo</button>}
        <button type="button" className="btn-secondary inline-flex items-center gap-2 text-sm" onClick={() => input.current?.click()}><Upload size={16} aria-hidden="true" /> Restaurar copia</button>
        <input ref={input} type="file" accept="application/json,text/plain,.json,.txt" className="hidden" aria-label="Archivo de copia" onChange={(event) => void read(event.currentTarget.files?.[0])} />
        <span className="text-sm text-muted">{lastBackup ? `Última copia: ${lastBackup === getToday() ? 'hoy' : formatDateShort(lastBackup)}` : 'Todavía no descargas ninguna copia.'}</span>
      </div>
      <p className="mt-3 text-sm text-muted">La copia no incluye los archivos de música que subiste.</p>
      {incoming && (
        <div role="alert" className="mt-4 rounded-2xl bg-primary-soft p-4">
          <p className="text-sm font-medium text-ink">Esta copia trae {describe(incoming).slice(0, 4).join(', ')}. Reemplazará todo lo que tienes ahora.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn-primary text-sm" onClick={() => void replace()}>Reemplazar con la copia</button>
            <button type="button" className="btn-secondary text-sm" onClick={() => setIncoming(null)}>Cancelar</button>
          </div>
        </div>
      )}
      {(note || message) && <p role="status" className="mt-3 text-sm text-ink">{note || message}</p>}
    </section>
  );
}
