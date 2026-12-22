import { useRef, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { downloadCalendarFile, type CalendarExportEntry } from '../utils/calendarExport';
import { getGoogleLink } from '../utils/externalCalendar';

export default function AddToCalendarButton({ entry, compact = false }: { entry: CalendarExportEntry; compact?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  const title = entry.kind === 'event' ? entry.event.title : entry.task.title;
  const date = entry.kind === 'event' ? entry.event.date : entry.task.dueDate;
  const close = () => dialog.current?.close();

  const download = () => {
    try {
      downloadCalendarFile(entry);
      close();
    } catch (reason) {
      console.error('No se pudo preparar el archivo de calendario.', reason);
      setError('No se pudo preparar el archivo de calendario.');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => { setError(''); dialog.current?.showModal(); }}
        aria-label={`Añadir ${title} a mi calendario`}
        title="Añadir a mi calendario"
        className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-token text-muted transition-colors hover:bg-primary-soft hover:text-primary ${compact ? 'h-8 w-8' : 'min-h-8 px-2.5 text-xs'}`}
      >
        <CalendarPlus size={15} aria-hidden="true" />
        {!compact && <span className="hidden sm:inline">Añadir a mi calendario</span>}
      </button>
      <dialog ref={dialog} className="choice-dialog" aria-label={`Añadir ${title} a mi calendario`} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        <div className="p-5">
          <h2 className="text-xl text-ink">Añadir a mi calendario</h2>
          <p className="mt-1 break-words text-sm text-muted">{title}</p>
          <div className="mt-4 grid gap-2">
            {date && <a className="btn-primary text-center text-sm" href={getGoogleLink(title, date, entry.kind === 'event' ? entry.event.time : undefined, entry.kind === 'event' ? entry.event.endTime : undefined)} target="_blank" rel="noopener noreferrer" onClick={close}>Google Calendar</a>}
            <button type="button" className="btn-secondary text-sm" onClick={download}>Apple, Outlook u otro</button>
            <button type="button" className="min-h-10 text-sm text-muted" onClick={close}>Cancelar</button>
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-ink">{error}</p>}
        </div>
      </dialog>
    </>
  );
}
