import { useSyncExternalStore } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { formatDate, getToday } from './dates';

/** Evento leído de Google, Outlook o iCloud. Solo se muestra: se edita en su calendario. */
export interface ExternalEvent { id: string; title: string; date: string; time: string; endTime?: string; calendar: string }
export interface ExternalCalendar { id: string; name: string; url: string; updatedAt: number; events: ExternalEvent[]; failed?: boolean }

/** La dirección es secreta: se queda en este dispositivo, fuera de las copias y de la nube. */
const KEY = 'jurisplanner-calendars';
const STALE = 15 * 60_000;
const DAY = 86_400_000;
const MAX_EVENTS = 1500;

function read(): ExternalCalendar[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is ExternalCalendar => typeof item?.url === 'string' && Array.isArray(item?.events)) : [];
  } catch {
    return [];
  }
}

let calendars = read();
const listeners = new Set<() => void>();

function write(next: ExternalCalendar[]) {
  calendars = next;
  listeners.forEach((listener) => listener());
  localStorage.setItem(KEY, JSON.stringify(next));
}

const pad = (value: number) => String(value).padStart(2, '0');
const getTime = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** Convierte el archivo en eventos sueltos, con las repeticiones ya desplegadas. */
export async function parseCalendar(text: string, now = Date.now()): Promise<{ name: string; events: ExternalEvent[] }> {
  const { default: ICAL } = await import('ical.js');
  const root = new ICAL.Component(ICAL.parse(text) as unknown[]);
  root.getAllSubcomponents('vtimezone').forEach((zone) => ICAL.TimezoneService.register(zone));
  const name = String(root.getFirstPropertyValue('x-wr-calname') ?? 'Mi calendario').slice(0, 60);
  const from = now - 60 * DAY;
  const to = now + 366 * DAY;
  const events: ExternalEvent[] = [];

  const add = (item: InstanceType<typeof ICAL.Event>, start: InstanceType<typeof ICAL.Time>, end: InstanceType<typeof ICAL.Time> | null) => {
    if (item.component.getFirstPropertyValue('status') === 'CANCELLED') return;
    const title = (item.summary || 'Ocupado').slice(0, 160);
    const first = start.isDate ? new Date(start.year, start.month - 1, start.day) : start.toJSDate();
    if (first.getTime() > to) return;
    if (start.isDate) {
      // Un evento de varios días aparece en cada uno; el día final no se incluye.
      const days = Math.max(1, Math.min(31, end ? Math.round((new Date(end.year, end.month - 1, end.day).getTime() - first.getTime()) / DAY) : 1));
      for (let index = 0; index < days; index += 1) {
        const day = new Date(first.getFullYear(), first.getMonth(), first.getDate() + index);
        if (day.getTime() >= from) events.push({ id: `${item.uid}-${formatDate(day)}`, title, date: formatDate(day), time: '', calendar: name });
      }
    } else if (first.getTime() >= from) {
      const last = end?.toJSDate();
      events.push({ id: `${item.uid}-${first.getTime()}`, title, date: formatDate(first), time: getTime(first), endTime: last && last > first ? getTime(last) : undefined, calendar: name });
    }
  };

  const components = root.getAllSubcomponents('vevent');
  const all = components.map((component) => new ICAL.Event(component));
  const exceptions = all.filter((item) => item.isRecurrenceException());
  const masters = new Set<string>();
  for (const item of all) {
    if (events.length >= MAX_EVENTS) break;
    if (item.isRecurrenceException() || !item.startDate) continue;
    masters.add(item.uid);
    if (!item.isRecurring()) {
      add(item, item.startDate, item.endDate);
      continue;
    }
    exceptions.filter((other) => other.uid === item.uid).forEach((other) => item.relateException(other));
    const iterator = item.iterator();
    // El límite evita quedarse recorriendo una repetición muy antigua o sin fin.
    for (let steps = 0; steps < 6000 && events.length < MAX_EVENTS; steps += 1) {
      const next = iterator.next();
      if (!next || next.toJSDate().getTime() > to) break;
      if (next.toJSDate().getTime() < from - 31 * DAY) continue;
      const occurrence = item.getOccurrenceDetails(next);
      add(occurrence.item, occurrence.startDate, occurrence.endDate);
    }
  }
  exceptions.filter((item) => !masters.has(item.uid)).forEach((item) => add(item, item.startDate, item.endDate));
  return { name, events: events.sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)) };
}

async function load(url: string) {
  const response = await fetch('/api/calendar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }) });
  if (response.status === 400) throw new Error('Esa dirección no es de Google Calendar, Outlook ni iCloud. Revisa que la copiaste completa.');
  if (!response.ok) throw new Error('No se pudo leer ese calendario. Comprueba que copiaste la dirección secreta en formato iCal.');
  return parseCalendar(await response.text());
}

export async function connectCalendar(value: string): Promise<ExternalCalendar> {
  const url = value.trim();
  if (calendars.some((item) => item.url === url)) throw new Error('Ese calendario ya está conectado.');
  const calendar = { id: uuidv4(), url, updatedAt: Date.now(), ...await load(url) };
  write([...calendars, calendar]);
  return calendar;
}

export const disconnectCalendar = (id: string) => write(calendars.filter((item) => item.id !== id));

export function clearCalendars() {
  write([]);
  localStorage.removeItem(KEY);
}

let refreshing = false;
/** Vuelve a leer lo que tenga más de quince minutos. Si falla, se conserva lo último que se leyó. */
export async function refreshCalendars(force = false): Promise<void> {
  if (refreshing || !navigator.onLine) return;
  const pending = calendars.filter((item) => force || Date.now() - item.updatedAt > STALE);
  if (!pending.length) return;
  refreshing = true;
  const results = new Map(await Promise.all(pending.map(async (item): Promise<[string, Partial<ExternalCalendar>]> => {
    try {
      return [item.id, { ...await load(item.url), updatedAt: Date.now(), failed: false }];
    } catch {
      return [item.id, { updatedAt: Date.now(), failed: true }];
    }
  })));
  refreshing = false;
  write(calendars.map((item) => ({ ...item, ...results.get(item.id) })));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const useCalendars = () => useSyncExternalStore(subscribe, () => calendars);

let grouped: { source: ExternalCalendar[]; byDate: Map<string, ExternalEvent[]> } = { source: [], byDate: new Map() };
function getByDate() {
  if (grouped.source !== calendars) {
    const byDate = new Map<string, ExternalEvent[]>();
    calendars.flatMap((item) => item.events).forEach((event) => byDate.set(event.date, [...(byDate.get(event.date) ?? []), event]));
    grouped = { source: calendars, byDate };
  }
  return grouped.byDate;
}
export const useExternalEvents = () => useSyncExternalStore(subscribe, getByDate);

/** Enlace que abre Google Calendar con el evento ya escrito. */
export function getGoogleLink(title: string, date: string, time?: string, endTime?: string): string {
  const compact = (value: string) => value.replaceAll('-', '');
  const nextDay = new Date(Date.parse(`${date || getToday()}T12:00:00Z`) + DAY).toISOString().slice(0, 10);
  let dates = `${compact(date)}/${compact(nextDay)}`;
  if (time) {
    const [hours, minutes] = time.split(':').map(Number);
    const end = endTime ?? `${pad((hours + 1) % 24)}:${pad(minutes)}`;
    dates = `${compact(date)}T${time.replace(':', '')}00/${compact(end <= time ? nextDay : date)}T${end.replace(':', '')}00`;
  }
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: title, dates, details: 'Desde JurisPlanner' })}`;
}
