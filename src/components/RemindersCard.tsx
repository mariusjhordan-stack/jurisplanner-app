import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { useApp, useAppActions } from '../context/AppContext';
import { getTodayInLima } from '../utils/dates';
import { getDeadlines } from '../utils/deadlines';
import { downloadCalendar, type CalendarExportEntry } from '../utils/calendarExport';

export default function RemindersCard() {
  const { state } = useApp();
  const { updateSettings } = useAppActions();
  const [message, setMessage] = useState('');
  const today = getTodayInLima();
  const entries: CalendarExportEntry[] = [
    ...getDeadlines(state, today).filter((item) => item.date >= today).map((item): CalendarExportEntry => ({
      kind: 'task',
      task: item.kind === 'task' ? item.task : {
        id: item.id, title: `${item.title}, ${item.course.name}`, dueDate: item.date, completed: false, priority: 'alta', tagId: item.course.id, createdAt: '',
      },
    })),
    ...state.events.filter((event) => event.date >= today).map((event): CalendarExportEntry => ({ kind: 'event', event })),
  ];

  const toggle = async (enabled: boolean) => {
    setMessage('');
    if (!enabled) {
      updateSettings({ reminders: false });
      return;
    }
    if (!('Notification' in window)) {
      setMessage('Este navegador no permite avisos. En iPhone, primero instala la app en la pantalla de inicio.');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') updateSettings({ reminders: true });
    else setMessage('Los avisos están bloqueados. Actívalos en los permisos del navegador.');
  };

  const exportAll = () => {
    try {
      downloadCalendar(entries, 'jurisplanner-plazos');
      setMessage('Abre el archivo para añadirlo a tu calendario.');
    } catch (error) {
      console.error('No se pudo preparar el calendario.', error);
      setMessage('No se pudo preparar el calendario.');
    }
  };

  return (
    <div className="card mb-4">
      <h3 className="text-sm font-medium text-ink">Recordatorios</h3>
      <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm text-ink">
        <input type="checkbox" checked={state.settings.reminders} onChange={(event) => void toggle(event.currentTarget.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--primary)]" />
        <span>Avisarme una vez al día de lo que vence hoy y mañana<span className="mt-1 block text-muted">Funciona al abrir la web o mientras está abierta.</span></span>
      </label>
      <button type="button" className="btn-secondary mt-4 inline-flex w-full items-center justify-center gap-2 text-sm" onClick={exportAll} disabled={!entries.length}>
        <CalendarPlus size={16} aria-hidden="true" /> Llevar mis plazos al calendario
      </button>
      <p className="mt-2 text-sm leading-relaxed text-muted">Con la web cerrada, el calendario del celular te avisa la víspera y el mismo día.</p>
      {message && <p role="status" className="mt-2 text-sm text-ink">{message}</p>}
    </div>
  );
}
