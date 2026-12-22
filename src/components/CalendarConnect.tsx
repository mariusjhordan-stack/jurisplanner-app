import { useState, type FormEvent } from 'react';
import { CalendarSync, LoaderCircle, Unplug } from 'lucide-react';
import { connectCalendar, disconnectCalendar, refreshCalendars, useCalendars } from '../utils/externalCalendar';

const SERVICES = {
  google: { label: 'Google', steps: ['En una computadora, abre Google Calendar y entra a Configuración.', 'A la izquierda, elige tu calendario y después «Integrar el calendario».', 'Copia la «Dirección secreta en formato iCal» y pégala aquí.'], link: 'https://calendar.google.com/calendar/r/settings' },
  outlook: { label: 'Outlook', steps: ['En Outlook web, abre Configuración, Calendario y «Calendarios compartidos».', 'En «Publicar un calendario», elige el tuyo con todos los detalles y publícalo.', 'Copia el enlace ICS y pégalo aquí.'], link: 'https://outlook.live.com/calendar' },
  apple: { label: 'iCloud', steps: ['En la app Calendario, abre la información de tu calendario.', 'Activa «Calendario público». Quien tenga ese enlace podrá verlo.', 'Copia el enlace y pégalo aquí.'], link: 'https://www.icloud.com/calendar' },
} as const;

/** Trae a la app los eventos de otro calendario. */
export default function CalendarConnect() {
  const calendars = useCalendars();
  const [service, setService] = useState<keyof typeof SERVICES>('google');
  const [url, setUrl] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const guide = SERVICES[service];

  const connect = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setMessage('');
    try {
      const added = await connectCalendar(url);
      setUrl('');
      setMessage(`Listo: ${added.events.length === 1 ? 'llegó 1 evento' : `llegaron ${added.events.length} eventos`} de ${added.name}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo conectar el calendario.');
    } finally {
      setPending(false);
    }
  };

  const refresh = async () => {
    setPending(true);
    await refreshCalendars(true);
    setPending(false);
    setMessage('Calendarios al día.');
  };

  return (
    <section className="card mb-5 sm:!p-6" aria-labelledby="connect-title">
      <h2 id="connect-title" className="text-2xl text-ink">Conecta tu calendario</h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">Tus eventos aparecen aquí y se actualizan solos cuando abres la app. Para cambiarlos, edítalos en su calendario.</p>

      {calendars.length > 0 && (
        <ul className="task-list mt-4">
          {calendars.map((calendar) => (
            <li key={calendar.id} className="flex items-center gap-3 p-3">
              <CalendarSync size={19} className="shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{calendar.name}</span>
                <span className="block text-sm text-muted">{calendar.failed ? 'No se pudo actualizar. Ves lo último que llegó.' : calendar.events.length === 1 ? '1 evento' : `${calendar.events.length} eventos`}</span>
              </span>
              <button type="button" className="icon-button" onClick={() => disconnectCalendar(calendar.id)} aria-label={`Desconectar ${calendar.name}`}><Unplug size={16} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Servicio">
            {(Object.keys(SERVICES) as (keyof typeof SERVICES)[]).map((id) => <button key={id} type="button" className="choice" aria-pressed={service === id} onClick={() => setService(id)}>{SERVICES[id].label}</button>)}
          </div>
          <ol className="mt-4 space-y-2 text-sm leading-relaxed text-ink">
            {guide.steps.map((step, index) => <li key={step} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">{index + 1}</span>{step}</li>)}
          </ol>
          <a href={guide.link} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-medium text-primary underline underline-offset-4">Abrir {guide.label}</a>
        </div>
        <form onSubmit={(event) => void connect(event)}>
          <label className="field-label">Dirección del calendario
            <input className="input-field mt-2 !font-normal" type="text" inputMode="url" autoComplete="off" spellCheck={false} required value={url} maxLength={1900} placeholder="https://calendar.google.com/calendar/ical/…" onChange={(event) => setUrl(event.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary inline-flex items-center gap-2 text-sm" disabled={pending}>{pending && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />} Conectar</button>
            {calendars.length > 0 && <button type="button" className="btn-secondary text-sm" disabled={pending} onClick={() => void refresh()}>Actualizar ahora</button>}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted">Trátala como una contraseña: con ella se puede leer tu calendario. Se guarda solo en este dispositivo. Pasa por nuestro servidor para leerlo, pero ahí no se guarda.</p>
          {message && <p role="status" className="mt-3 text-sm font-medium text-ink">{message}</p>}
        </form>
      </div>
    </section>
  );
}
