import { useState, type FormEvent } from 'react';
import { BookOpen, CalendarDays, ChevronRight, PartyPopper, Pin, Plus } from 'lucide-react';
import { useApp, useAppActions } from '../context/AppContext';
import EmptyScene from './EmptyScene';
import type { CalendarEvent } from '../types';
import { formatDateLong, formatDateShort, getDayNumber, getToday } from '../utils/dates';
import { getDaysUntil, getDueLabel } from '../utils/deadlines';
import DueMoon from './DueMoon';
import PageHeader from './PageHeader';
import { getCourseColorStyle } from '../utils/courseColors';
import { useExternalEvents } from '../utils/externalCalendar';
import AddToCalendarButton from './AddToCalendarButton';
import EditDelete from './EditDelete';
import GrowingField from './GrowingField';

export default function EventsView() {
  const { state } = useApp();
  const { addEvent, updateEvent, deleteEvent } = useAppActions();
  const externalEvents = useExternalEvents();
  const [editingId, setEditingId] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('08:00');
  const [endTime, setEndTime] = useState('');
  const [tagId, setTagId] = useState('');
  const [eventType, setEventType] = useState<CalendarEvent['type']>('otro');

  const openForm = (event?: CalendarEvent) => {
    setEditingId(event?.id ?? null);
    setTitle(event?.title ?? '');
    setDate(event?.date ?? '');
    setTime(event?.time ?? '08:00');
    setEndTime(event?.endTime ?? '');
    setTagId(event && event.tagId !== 'personal' ? event.tagId : '');
    setEventType(event?.type ?? 'otro');
    setShowForm(true);
    if (event) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const removeEvent = (id: string) => {
    deleteEvent(id);
    if (editingId === id) setShowForm(false);
  };

  const handleSave = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    if (!title.trim() || !date) return;
    const details = {
      title: title.trim(),
      date,
      time,
      endTime: endTime || undefined,
      tagId: tagId || 'personal',
      type: eventType,
    };
    if (editingId) updateEvent({ ...details, id: editingId });
    else addEvent(details);
    setShowForm(false);
  };

  const externalNames = new Map<string, string>();
  const external = [...externalEvents.values()].flat().map((event): CalendarEvent => {
    externalNames.set(event.id, event.calendar);
    return { id: event.id, title: event.title, date: event.date, time: event.time, endTime: event.endTime, tagId: '', type: 'otro' };
  });
  const today = getToday();
  const soon = new Date(Date.parse(`${today}T12:00:00Z`) + 60 * 86_400_000).toISOString().slice(0, 10);
  const sortedEvents = [...state.events, ...external.filter((event) => event.date >= today && event.date <= soon)].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.time.localeCompare(b.time);
  });

  const upcoming = sortedEvents.filter((event) => event.date >= today);
  const past = sortedEvents.filter((event) => event.date < today).reverse();
  const next = upcoming[0];

  const groupByDate = (events: CalendarEvent[]) => Object.entries(events.reduce<Record<string, CalendarEvent[]>>((groups, event) => {
    (groups[event.date] ??= []).push(event);
    return groups;
  }, {}));

  const getTag = (id: string) => state.tags.find((t) => t.id === id);

  const typeIcons = {
    clase: BookOpen,
    examen: CalendarDays,
    salida: PartyPopper,
    otro: Pin,
  };

  const renderGroups = (events: CalendarEvent[]) => (
    <div className="space-y-6">
      {groupByDate(events).map(([dateStr, dayEvents]) => (
        <section key={dateStr} className="agenda-day">
          <h3 className={dateStr === today ? 'is-today' : ''} aria-label={formatDateLong(dateStr)}>
            <span className="block font-serif text-4xl leading-none">{getDayNumber(dateStr)}</span>
            <span className="mt-1 block font-sans text-sm tracking-normal">{dateStr === today ? 'hoy' : formatDateShort(dateStr).replace(/ \d+/, '')}</span>
          </h3>
          <div className="space-y-2">
            {dayEvents.map((event) => {
              const tag = getTag(event.tagId);
              const EventIcon = typeIcons[event.type];
              return (
                <div key={event.id} className="card group flex flex-wrap items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary"
                    style={tag ? getCourseColorStyle(tag.color, tag.id) : undefined}
                  >
                    <EventIcon size={20} aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1 basis-24">
                    <p className="font-medium text-sm text-ink break-words">
                      {event.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted">
                        {event.time || 'Todo el día'}{event.endTime ? ` – ${event.endTime}` : ''}
                      </span>
                      {tag && (
                        <span className="tag text-[10px]" style={getCourseColorStyle(tag.color, tag.id)}>
                          {tag.name}
                        </span>
                      )}
                    </div>
                  </div>

                  {externalNames.has(event.id)
                    ? <span className="text-sm text-muted">{externalNames.get(event.id)}</span>
                    : <><AddToCalendarButton entry={{ kind: 'event', event }} /><EditDelete name={event.title} onEdit={() => openForm(event)} onDelete={() => removeEvent(event.id)} /></>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );

  return (
    <div className="animate-fade-in mx-auto w-full max-w-[960px]">
      <PageHeader scene="eventos"
        title="Eventos"
        subtitle="Clases, actividades y fechas importantes."
        action={(
          <button
            type="button"
            onClick={() => (showForm && !editingId ? setShowForm(false) : openForm())}
            className="btn-primary inline-flex items-center gap-2 text-sm"
          >
            <Plus size={16} strokeWidth={1.5} aria-hidden="true" /> Nuevo evento
          </button>
        )}
      >
        {next && (
          <section className="flex items-center gap-5 sm:gap-7">
            <DueMoon days={getDaysUntil(next.date, today)} size={96} className="outlook-moon" />
            <div className="min-w-0 flex-1">
              <p className="outlook-soft text-sm">{getDueLabel(getDaysUntil(next.date, today))}{next.time ? `, a las ${next.time}` : ''}</p>
              <h2 className="mt-1 break-words text-2xl leading-tight sm:text-3xl">{next.title}</h2>
            </div>
          </section>
        )}
      </PageHeader>

      {showForm && (
        <form key={editingId ?? 'new'} onSubmit={handleSave} className="card mb-5 grid animate-fade-in gap-4 sm:grid-cols-6">
          <h2 className="text-xl text-ink sm:col-span-6">{editingId ? 'Editar evento' : 'Nuevo evento'}</h2>
          <label className="field-label !mb-0 sm:col-span-6">Nombre<GrowingField autoFocus required value={title} onChange={(event) => setTitle(event.target.value)} className="input-field mt-2 !font-normal" /></label>
          <label className="field-label !mb-0 sm:col-span-2">Fecha<input type="date" required value={date} onChange={(event) => setDate(event.target.value)} className="input-field mt-2 !font-normal" /></label>
          <label className="field-label !mb-0 sm:col-span-2">Empieza<input type="time" required value={time} onChange={(event) => setTime(event.target.value)} className="input-field mt-2 !font-normal" /></label>
          <label className="field-label !mb-0 sm:col-span-2">Termina (opcional)<input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} className="input-field mt-2 !font-normal" /></label>
          <label className="field-label !mb-0 sm:col-span-3">Tipo
            <select value={eventType} onChange={(event) => setEventType(event.target.value as CalendarEvent['type'])} className="input-field mt-2 !font-normal">
              <option value="clase">Clase</option>
              <option value="examen">Examen</option>
              <option value="salida">Salida</option>
              <option value="otro">Otro</option>
            </select>
          </label>
          <label className="field-label !mb-0 sm:col-span-3">Curso
            <select value={tagId} onChange={(event) => setTagId(event.target.value)} className="input-field mt-2 !font-normal">
              <option value="">Sin curso</option>
              {state.tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
            </select>
          </label>
          <div className="flex gap-2 sm:col-span-6">
            <button type="submit" className="btn-primary text-sm">{editingId ? 'Guardar cambios' : 'Guardar evento'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-sm">Cancelar</button>
          </div>
        </form>
      )}

      {renderGroups(upcoming)}
      {past.length > 0 && (
        <details className="done-group mt-7">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-muted"><ChevronRight size={16} aria-hidden="true" /> Eventos pasados ({past.length})</summary>
          <div className="mt-3">{renderGroups(past)}</div>
        </details>
      )}

      {sortedEvents.length === 0 && (
        <EmptyScene title="Tu agenda está libre" action={<button type="button" onClick={() => openForm()} className="btn-night is-lit"><Plus size={15} aria-hidden="true" /> Añadir evento</button>}>
          Anota clases especiales, salidas o fechas que no quieres olvidar.
        </EmptyScene>
      )}
    </div>
  );
}
