import { useMemo, useState, type DragEvent } from 'react';
import { CalendarClock, CalendarSync, Check, ChevronLeft, ChevronRight, ClipboardList, Clock3, Plus } from 'lucide-react';
import type { NavTab } from '../types';
import { useApp, useAppActions } from '../context/AppContext';
import { formatDate, formatDateLong, formatDateShort, getDayNumber, getDayShort, getWeekDates, isToday, getToday } from '../utils/dates';
import { getCourseColorStyle } from '../utils/courseColors';
import PageHeader from './PageHeader';
import AddToCalendarButton from './AddToCalendarButton';
import DayNote from './DayNote';
import HabitMark from './HabitMark';
import { animateCompletion } from '../utils/completionAnimation';
import { getGradeCourses } from '../utils/gradebook';
import { getWeekday, SCHEDULE_CLASS_TYPES } from '../utils/schedule';
import { useExternalEvents } from '../utils/externalCalendar';
import QuickTask from './QuickTask';
import ScheduleView from './ScheduleView';

const DRAG_TYPE = 'application/x-jurisplanner';

function getWeekOffset(date: string): number {
  const currentWeek = getWeekDates(getToday())[0];
  const targetWeek = getWeekDates(date)[0];
  return Math.round(
    (new Date(`${targetWeek}T12:00:00Z`).getTime() - new Date(`${currentWeek}T12:00:00Z`).getTime())
      / (7 * 24 * 60 * 60 * 1000),
  );
}

export default function WeekView({
  onNavigate,
  initialDate = getToday(),
  initialMode = 'agenda',
}: {
  onNavigate: (tab: NavTab) => void;
  initialDate?: string;
  initialMode?: 'agenda' | 'schedule';
}) {
  const { state } = useApp();
  const { toggleTask, toggleHabitToday, updateTask, updateEvent } = useAppActions();
  const [weekOffset, setWeekOffset] = useState(() => getWeekOffset(initialDate));
  const [selected, setSelected] = useState(initialDate);
  const [dropDate, setDropDate] = useState<string | null>(null);
  const [mode, setMode] = useState<'agenda' | 'schedule'>(initialMode);
  const base = useMemo(() => {
    const date = new Date(`${getToday()}T12:00:00`);
    date.setDate(date.getDate() + weekOffset * 7);
    return formatDate(date);
  }, [weekOffset]);
  const dates = useMemo(() => getWeekDates(base), [base]);
  const gradeCourses = useMemo(
    () => getGradeCourses(state.tags, state.settings.selectedCiclo),
    [state.settings.selectedCiclo, state.tags],
  );
  const gradeCoursesById = useMemo(() => new Map(gradeCourses.map((course) => [course.id, course])), [gradeCourses]);

  const externalEvents = useExternalEvents();

  const getDayItems = (date: string) => ({
    external: externalEvents.get(date) ?? [],
    events: state.events.filter((event) => event.date === date).sort((a, b) => a.time.localeCompare(b.time)),
    scheduleClasses: state.scheduleClasses
      .filter((scheduleClass) => scheduleClass.day === getWeekday(date))
      .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    tasks: state.tasks.filter((task) => task.dueDate === date),
    evaluations: state.evaluations.filter((evaluation) => (
      evaluation.date === date && gradeCoursesById.has(evaluation.courseId)
    )),
    habits: state.habits,
  });

  const renderAgenda = (date: string) => {
    const { external, events, scheduleClasses, tasks, evaluations, habits } = getDayItems(date);
    return (
      <div className="space-y-2">
        {scheduleClasses.map((scheduleClass) => {
          const course = gradeCoursesById.get(scheduleClass.courseId);
          const type = SCHEDULE_CLASS_TYPES.find((item) => item.value === scheduleClass.type)?.label ?? 'Teoría';
          return (
            <article key={scheduleClass.id} className="card flex items-center gap-3 !p-3.5" style={getCourseColorStyle(course?.color ?? '', scheduleClass.courseId)}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/40">
                <Clock3 size={18} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-medium">{course?.name ?? 'Curso no disponible'}</span>
                <span className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <span>{scheduleClass.startTime}–{scheduleClass.endTime}</span>
                  <span>{type}</span>
                  {scheduleClass.classroom && <span>{scheduleClass.classroom}</span>}
                </span>
              </span>
            </article>
          );
        })}
        {external.map((event) => (
          <article key={event.id} className="card flex items-center gap-3 !p-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--night)] text-[var(--on-night)]"><CalendarSync size={18} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><span className="block break-words text-sm font-medium text-ink">{event.title}</span><span className="mt-1 block text-sm text-muted">{event.time ? `${event.time}${event.endTime ? ` – ${event.endTime}` : ''}` : 'Todo el día'}, {event.calendar}</span></span>
          </article>
        ))}
        {events.map((event) => {
          const tag = state.tags.find((item) => item.id === event.tagId);
          return (
            <article key={event.id} className="card flex items-center gap-3 !p-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-ink" style={tag ? getCourseColorStyle(tag.color, tag.id) : undefined}>
                <CalendarClock size={18} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-medium text-ink">{event.title}</span>
                <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="inline-flex items-center gap-1"><Clock3 size={13} aria-hidden="true" />{event.time}{event.endTime ? ` – ${event.endTime}` : ''}</span>
                  {tag && <span className="tag !px-2.5 !py-1 text-[10px]" style={getCourseColorStyle(tag.color, tag.id)}>{tag.name}</span>}
                </span>
              </span>
              <AddToCalendarButton compact entry={{ kind: 'event', event }} />
            </article>
          );
        })}
        {evaluations.map((evaluation) => {
          const course = gradeCoursesById.get(evaluation.courseId);
          if (!course) return null;
          return (
            <article key={evaluation.id} className="card flex items-center gap-3 !p-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full" style={getCourseColorStyle(course.color, course.id)}>
                <ClipboardList size={18} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-medium text-ink">{evaluation.name}</span>
                <span className="mt-1 block text-xs text-muted">
                  Evaluación · {course.name} · Semana {evaluation.week}
                  {evaluation.grade === null ? '' : ` · Nota ${evaluation.grade}`}
                </span>
              </span>
              <button type="button" onClick={() => onNavigate('notas')} className="text-xs font-medium text-primary">Notas</button>
            </article>
          );
        })}
        {tasks.map((task) => {
          const tag = state.tags.find((item) => item.id === task.tagId);
          return (
            <div key={task.id} className="card flex items-center gap-3 !p-3.5">
              <button
                type="button"
                onClick={(event) => {
                  if (!task.completed) animateCompletion(event.currentTarget.closest('.card'));
                  toggleTask(task.id);
                }}
                aria-label={task.completed ? `Marcar ${task.title} como pendiente` : `Completar ${task.title}`}
                aria-pressed={task.completed}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${task.completed ? 'bg-primary text-on-primary' : 'bg-surface-2 text-muted'}`}>
                  {task.completed && <Check size={16} aria-hidden="true" />}
                </span>
                <span className={`min-w-0 flex-1 break-words text-sm ${task.completed ? 'text-muted line-through' : 'text-ink'}`}>{task.title}</span>
                {tag && <span className="tag !px-2.5 !py-1 text-[10px]" style={getCourseColorStyle(tag.color, tag.id)}>{tag.name}</span>}
              </button>
              <AddToCalendarButton compact entry={{ kind: 'task', task }} />
            </div>
          );
        })}
        {habits.map((habit) => {
          const completed = habit.completedDates.includes(date);
          const canToggle = date === getToday();
          return (
            <button
              key={habit.id}
              type="button"
              onClick={(event) => {
                if (!canToggle) return;
                if (!completed) animateCompletion(event.currentTarget);
                toggleHabitToday(habit.id);
              }}
              disabled={!canToggle}
              className="card flex w-full items-center gap-3 !p-3.5 text-left disabled:cursor-default"
            >
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${completed ? 'bg-primary-soft text-primary' : 'bg-surface-2 text-muted'}`}>
                <HabitMark value={habit.icon} size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-medium text-ink">{habit.name}</span>
                <span className="mt-1 block text-xs text-muted">{completed ? 'Completado' : 'Pendiente'}</span>
              </span>
              {completed && <Check size={17} className="shrink-0 text-primary" aria-label="Completado" />}
            </button>
          );
        })}
        {!external.length && !scheduleClasses.length && !events.length && !tasks.length && !evaluations.length && !habits.length && (
          <div className="flex items-center justify-between gap-3 py-2">
            <p className="text-sm text-muted">Aún no hay nada para este día.</p>
            <button type="button" className="btn-secondary inline-flex shrink-0 items-center gap-2 text-sm" onClick={() => onNavigate('eventos')}>
              <Plus size={15} aria-hidden="true" /> Añadir
            </button>
          </div>
        )}
      </div>
    );
  };

  const startDrag = (event: DragEvent, kind: 'task' | 'event', id: string) => {
    event.dataTransfer.setData(DRAG_TYPE, `${kind}:${id}`);
    event.dataTransfer.effectAllowed = 'move';
  };

  const dropOn = (event: DragEvent, date: string) => {
    setDropDate(null);
    const data = event.dataTransfer.getData(DRAG_TYPE);
    if (!data) return;
    event.preventDefault();
    const [kind, id] = [data.slice(0, data.indexOf(':')), data.slice(data.indexOf(':') + 1)];
    const task = kind === 'task' && state.tasks.find((item) => item.id === id);
    const calendarEvent = kind === 'event' && state.events.find((item) => item.id === id);
    if (task && task.dueDate !== date) updateTask({ ...task, dueDate: date });
    if (calendarEvent && calendarEvent.date !== date) updateEvent({ ...calendarEvent, date });
  };

  const renderBoardDay = (date: string) => {
    const { external, events, scheduleClasses, tasks, evaluations, habits } = getDayItems(date);
    const completedTasks = tasks.filter((task) => task.completed).length;
    const completedHabits = habits.filter((habit) => habit.completedDates.includes(date)).length;
    const total = tasks.length + habits.length;
    const completed = completedTasks + completedHabits;
    const progress = total ? Math.round((completed / total) * 100) : 0;
    const today = isToday(date);

    return (
      <article
        key={date}
        className={`flex min-h-[400px] min-w-0 flex-col overflow-hidden rounded-2xl border bg-surface ${today ? 'border-primary' : 'border-token'} ${dropDate === date ? 'is-drop' : ''}`}
        aria-current={today ? 'date' : undefined}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
          event.preventDefault();
          setDropDate(date);
        }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropDate(null); }}
        onDrop={(event) => dropOn(event, date)}
      >
        <header className={`px-3 py-3.5 ${today ? 'night-panel !rounded-none' : 'border-b border-token bg-soft'}`}>
          <h3 className="flex items-baseline gap-2">
            <span className="text-3xl leading-none">{getDayNumber(date)}</span>
            <span className="font-sans text-sm tracking-normal">{today ? 'hoy' : getDayShort(date)}</span>
          </h3>
          <p className="mt-2 text-xs opacity-80">{total ? `${completed} de ${total} hechos` : 'Día libre'}</p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-current/20" role="progressbar" aria-label={`Progreso de ${formatDateShort(date)}`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-current transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        </header>

        <div className="flex-1 space-y-2 p-2">
          {scheduleClasses.map((scheduleClass) => {
            const course = gradeCoursesById.get(scheduleClass.courseId);
            return (
              <div key={scheduleClass.id} className="rounded-xl border border-white/60 p-2" style={getCourseColorStyle(course?.color ?? '', scheduleClass.courseId)}>
                <span className="block text-xs font-medium">{scheduleClass.startTime}–{scheduleClass.endTime}</span>
                <p className="mt-1 hyphens-auto break-words text-[13px] leading-snug font-semibold">{course?.name ?? 'Curso no disponible'}</p>
                <span className="mt-1 block text-xs">
                  {SCHEDULE_CLASS_TYPES.find((item) => item.value === scheduleClass.type)?.label ?? 'Teoría'}
                  {scheduleClass.classroom ? ` · ${scheduleClass.classroom}` : ''}
                </span>
              </div>
            );
          })}
          {external.map((event) => (
            <div key={event.id} className="rounded-xl bg-[var(--night)] p-2 text-[var(--on-night)]" title={event.calendar}>
              <span className="block text-xs font-medium">{event.time || 'Todo el día'}</span>
              <p className="mt-1 hyphens-auto break-words text-[13px] leading-snug font-medium">{event.title}</p>
            </div>
          ))}
          {events.map((event) => {
            const tag = state.tags.find((item) => item.id === event.tagId);
            return (
              <div key={event.id} draggable onDragStart={(drag) => startDrag(drag, 'event', event.id)} onDragEnd={() => setDropDate(null)} className="is-draggable flex items-start gap-1 rounded-xl border border-token bg-soft p-2">
                <div className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-muted">{event.time}{event.endTime ? ` – ${event.endTime}` : ''}</span>
                  <p className="mt-1 hyphens-auto break-words text-[13px] leading-snug font-medium text-ink">{event.title}</p>
                  {tag && <span className="mt-1.5 inline-flex max-w-full rounded-lg px-2 py-0.5 text-xs" style={getCourseColorStyle(tag.color, tag.id)}>{tag.name}</span>}
                </div>
              </div>
            );
          })}
          {evaluations.map((evaluation) => {
            const course = gradeCoursesById.get(evaluation.courseId);
            if (!course) return null;
            return (
              <button
                key={evaluation.id}
                type="button"
                onClick={() => onNavigate('notas')}
                className="flex w-full items-start gap-1.5 rounded-xl border border-token p-2 text-left"
                style={getCourseColorStyle(course.color, course.id)}
                title={`${course.name} · Semana ${evaluation.week}${evaluation.grade === null ? '' : ` · Nota ${evaluation.grade}`}`}
              >
                <ClipboardList size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block hyphens-auto break-words text-[13px] leading-snug font-medium">{evaluation.name}</span>
                  <span className="mt-0.5 block truncate text-xs">{course.name}{evaluation.grade === null ? '' : ` · ${evaluation.grade}`}</span>
                </span>
              </button>
            );
          })}
          {tasks.map((task) => {
            const tag = state.tags.find((item) => item.id === task.tagId);
            return (
              <div key={task.id} draggable onDragStart={(drag) => startDrag(drag, 'task', task.id)} onDragEnd={() => setDropDate(null)} className="is-draggable flex items-start gap-1 rounded-xl border border-token bg-surface p-2">
                <button
                  type="button"
                  onClick={(event) => {
                    if (!task.completed) animateCompletion(event.currentTarget.closest('div'));
                    toggleTask(task.id);
                  }}
                  aria-label={task.completed ? `Marcar ${task.title} como pendiente` : `Completar ${task.title}`}
                  aria-pressed={task.completed}
                  className="flex min-w-0 flex-1 items-start gap-1.5 text-left"
                >
                  <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${task.completed ? 'border-primary bg-primary text-on-primary' : 'border-token text-transparent'}`}>
                    {task.completed && <Check size={10} aria-hidden="true" />}
                  </span>
                  <span className="min-w-0">
                    <span className={`block hyphens-auto break-words text-[13px] leading-snug ${task.completed ? 'text-muted line-through' : 'text-ink'}`}>{task.title}</span>
                    {tag && <span className="mt-1 inline-flex max-w-full rounded-lg px-2 py-0.5 text-xs" style={getCourseColorStyle(tag.color, tag.id)}>{tag.name}</span>}
                  </span>
                </button>
              </div>
            );
          })}
          {habits.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Hábitos">
              {habits.map((habit) => {
                const done = habit.completedDates.includes(date);
                return (
                  <button
                    type="button"
                    key={habit.id}
                    onClick={(event) => {
                      if (!done) animateCompletion(event.currentTarget);
                      toggleHabitToday(habit.id);
                    }}
                    disabled={!today}
                    title={habit.name}
                    aria-label={`${habit.name}: ${done ? 'completado' : 'pendiente'}`}
                    className={`grid h-8 w-8 place-items-center rounded-full ${done ? 'bg-primary text-on-primary' : 'bg-soft text-muted'}`}
                  >
                    <HabitMark value={habit.icon} size={15} />
                  </button>
                );
              })}
            </div>
          )}
          {!external.length && !scheduleClasses.length && !events.length && !tasks.length && !evaluations.length && !habits.length && (
            <button type="button" onClick={() => onNavigate('eventos')} className="flex min-h-20 w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-token text-xs text-muted hover:text-primary">
              <Plus size={15} aria-hidden="true" /> Añadir evento
            </button>
          )}
        </div>
        <div className="space-y-2 p-2 pt-0"><QuickTask date={date} /><DayNote date={date} compact /></div>
      </article>
    );
  };

  const changeWeek = (offset: number) => {
    setWeekOffset((current) => current + offset);
    setSelected((current) => {
      const date = new Date(`${current}T12:00:00`);
      date.setDate(date.getDate() + offset * 7);
      return formatDate(date);
    });
  };

  return (
    <div className="animate-fade-in">
      <PageHeader scene="semana"
        title="Mi semana"
        subtitle="Lo que tienes por delante, día por día."
        action={(
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Semana anterior" onClick={() => changeWeek(-1)} className="btn-secondary !px-3">
              <ChevronLeft size={17} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => { setWeekOffset(0); setSelected(getToday()); }} className="btn-secondary !px-3 text-xs">Hoy</button>
            <button type="button" aria-label="Semana siguiente" onClick={() => changeWeek(1)} className="btn-secondary !px-3">
              <ChevronRight size={17} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        )}
      />

      <div role="tablist" aria-label="Vistas de Semana" className="mb-4 inline-flex rounded-full border border-token bg-surface p-1">
        <button type="button" role="tab" aria-selected={mode === 'agenda'} onClick={() => setMode('agenda')} className={`rounded-full px-4 py-2 text-sm ${mode === 'agenda' ? 'bg-primary text-on-primary' : 'text-muted'}`}>
          Agenda
        </button>
        <button type="button" role="tab" aria-selected={mode === 'schedule'} onClick={() => setMode('schedule')} className={`rounded-full px-4 py-2 text-sm ${mode === 'schedule' ? 'bg-primary text-on-primary' : 'text-muted'}`}>
          Horario
        </button>
      </div>

      {mode === 'agenda' ? (
        <>
          <div className="mb-3 flex gap-2 overflow-x-auto snap-x snap-mandatory pb-3 lg:hidden">
            {dates.map((date) => (
              <button
                key={date}
                type="button"
                onClick={() => setSelected(date)}
                aria-pressed={selected === date}
                className={`card min-w-[92px] shrink-0 snap-start !p-3 text-center ${selected === date ? 'ring-2 ring-token' : ''}`}
              >
                <span className="block text-xs font-medium text-ink">{formatDateShort(date)}</span>
                {isToday(date) && <span className="mt-1 block text-[10px] text-primary">Hoy</span>}
              </button>
            ))}
          </div>

          <section className="card lg:hidden">
            <header className="mb-4">
              <h2 className="font-semibold text-ink">{formatDateLong(selected)}</h2>
            </header>
            <div className="mb-3">
              <DayNote date={selected} />
            </div>
            {renderAgenda(selected)}
            <div className="mt-3"><QuickTask date={selected} /></div>
          </section>

          <section className="hidden lg:block">
            <p className="mb-3 text-sm text-muted">Arrastra una tarea o un evento para cambiarlo de día.</p>
            <div className="snap-x snap-mandatory overflow-x-auto pb-3">
              <div className="grid min-w-[960px] grid-cols-7 gap-2.5">
                {dates.map(renderBoardDay)}
              </div>
            </div>
          </section>
        </>
      ) : (
        <ScheduleView dates={dates} selectedDate={selected} onSelectDate={setSelected} />
      )}
    </div>
  );
}
