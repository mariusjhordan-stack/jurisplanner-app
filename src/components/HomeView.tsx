import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, CalendarDays, Check, Clock3, ClipboardList, Download, GraduationCap, Heart, Layers, LayoutDashboard, Palette, Pause, Play, Plus, Sprout, X } from 'lucide-react';
import type { NavTab } from '../types';
import { useApp, useAppActions } from '../context/AppContext';
import CampusScene from './CampusScene';
import { getLocucion } from '../data/locuciones';
import HomeCustomizer from './HomeCustomizer';
import { HOME_BLOCKS, type HomeBlock } from '../utils/homeLayout';
import HabitMark from './HabitMark';
import { getTecnica } from '../data/tecnicas';
import { getEmblem } from '../utils/career';
import { formatDateLong, formatDateShort, getGreetingInLima, getStreakCount, getTodayInLima } from '../utils/dates';
import DueMoon from './DueMoon';
import { getDaysUntil, getDeadlines, getDueLabel } from '../utils/deadlines';
import { animateCompletion } from '../utils/completionAnimation';
import { getGradeCourses } from '../utils/gradebook';
import type { PlayerController } from '../hooks/usePlayer';
import { isPlayable } from '../utils/songs';
import { SOUNDS } from '../utils/sounds';
import { getCourseColorStyle } from '../utils/courseColors';
import { getCurrentTimeInLima, getWeekdayInLima, isClassInProgress, SCHEDULE_CLASS_TYPES, timeToMinutes } from '../utils/schedule';

interface HomeViewProps {
  onNavigate: (tab: NavTab) => void;
  onReviewCards: () => void;
  player: PlayerController;
  showInstallCard: boolean;
  onInstall: () => void;
  onDismissInstallCard: () => void;
}

export default function HomeView({ onNavigate, onReviewCards, player, showInstallCard, onInstall, onDismissInstallCard }: HomeViewProps) {
  const { state, activeTheme } = useApp();
  const { toggleTask, toggleHabitToday, updateSettings } = useAppActions();
  const [customizing, setCustomizing] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const today = getTodayInLima();
  const currentTime = getCurrentTimeInLima(now);
  const todayHabits = state.habits.map((habit) => ({
    ...habit,
    completed: habit.completedDates.includes(today),
  }));
  const completedHabits = todayHabits.filter((habit) => habit.completed).length;
  const habitProgress = todayHabits.length ? Math.round((completedHabits / todayHabits.length) * 100) : 0;
  const currentStreak = Math.max(0, ...state.habits.map((habit) => getStreakCount(habit.completedDates)), 0);
  const hasData = state.tasks.length > 0 || state.habits.length > 0 || state.events.length > 0 || state.evaluations.length > 0 || state.scheduleClasses.length > 0;
  const gradeCourses = getGradeCourses(state.tags, state.settings.selectedCiclo);
  const nextClass = state.scheduleClasses
    .filter((scheduleClass) => (
      scheduleClass.day === getWeekdayInLima(today)
      && timeToMinutes(scheduleClass.endTime) > timeToMinutes(currentTime)
    ))
    .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];
  const nextClassCourse = nextClass ? gradeCourses.find((course) => course.id === nextClass.courseId) : undefined;
  const deadlines = getDeadlines(state, today);
  const lateCount = deadlines.filter((deadline) => deadline.date < today).length;
  const nextDeadline = deadlines.find((deadline) => deadline.date >= today);
  const nextDays = nextDeadline ? getDaysUntil(nextDeadline.date, today) : 14;
  const dueCards = state.flashcards.filter((card) => card.due <= today).length;
  const { name, career, legalTools, homeLayout: layout } = state.settings;
  const locucion = getLocucion(today);
  const tecnica = getTecnica(today);
  const daily = legalTools
    ? <><h2 className="font-sans text-sm font-medium tracking-normal text-ink">Locución jurídica del día</h2><p lang="la" className="mt-3 font-serif text-3xl italic leading-tight text-ink">{locucion.latin}</p><p className="mt-3 text-[15px] leading-relaxed text-ink">{locucion.meaning}</p></>
    : <><h2 className="font-sans text-sm font-medium tracking-normal text-ink">Técnica de estudio del día</h2><p className="mt-3 font-serif text-3xl leading-tight text-ink">{tecnica.title}</p><p className="mt-3 text-[15px] leading-relaxed text-ink">{tecnica.detail}</p></>;
  const todayTasks = state.tasks.filter((task) => task.dueDate === today);
  const todayTotal = todayTasks.length + todayHabits.length;
  const todayDone = todayTasks.filter((task) => task.completed).length + completedHabits;
  const music = player.current ?? player.songs.find((song) => song.favorita && isPlayable(song)) ?? player.songs.find(isPlayable) ?? SOUNDS[0];
  const visibleDeadlines = deadlines.slice(0, 5);
  const phrase = state.frases.length
    ? state.frases[(Number(today.slice(-2)) - 1) % state.frases.length]
    : '';
  const dateLabel = formatDateLong(today);

  const weeklySummary = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T12:00:00`);
    date.setDate(date.getDate() - (6 - index));
    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const taskDone = state.tasks.filter((task) => task.completed && task.dueDate === iso).length;
    const habitDone = state.habits.filter((habit) => habit.completedDates.includes(iso)).length;
    return { iso, label: new Intl.DateTimeFormat('es-PE', { weekday: 'short' }).format(date).replace(/\./g, '').toLowerCase(), done: taskDone + habitDone, total: state.tasks.filter((task) => task.dueDate === iso).length + state.habits.length };
  });

  const blocks: Record<HomeBlock, ReactNode> = {
    clase: nextClass && nextClassCourse && (
        <section className="card flex items-center gap-4" style={getCourseColorStyle(nextClassCourse.color, nextClassCourse.id)}>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/40">
            <Clock3 size={21} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="section-eyebrow">{isClassInProgress(nextClass, today, currentTime) ? 'En curso ahora' : 'Tu horario'}</p>
            <h2 className="mt-1 text-xl">Próxima clase</h2>
            <p className="mt-1 truncate text-sm font-medium">{nextClassCourse.name}</p>
            <p className="mt-1 text-xs">
              {nextClass.startTime}–{nextClass.endTime} · {SCHEDULE_CLASS_TYPES.find((item) => item.value === nextClass.type)?.label ?? 'Teoría'}
              {nextClass.classroom ? ` · ${nextClass.classroom}` : ''}
            </p>
          </div>
        </section>
    ),
    plazos: (state.tasks.length > 0 || deadlines.length > 0) && (
        <section className="card flex flex-col">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl text-ink">Próximos plazos</h2>
              {lateCount > 0 && (
                <p className="mt-1 text-sm font-medium text-late">
                  {lateCount === 1 ? '1 tarea atrasada' : `${lateCount} tareas atrasadas`}
                </p>
              )}
            </div>
            <button type="button" className="min-h-10 text-sm font-medium text-primary" onClick={() => onNavigate('tareas')}>
              Ver todos
            </button>
          </div>
          {visibleDeadlines.length ? (
            <ul className="task-list">
              {visibleDeadlines.map((deadline) => {
                const days = getDaysUntil(deadline.date, today);
                return (
                  <li key={`${deadline.kind}-${deadline.id}`} className="task-row !items-center">
                    {deadline.kind === 'task' ? (
                      <button
                        type="button"
                        className="task-check"
                        aria-label={`Completar ${deadline.title}`}
                        onClick={(event) => {
                          animateCompletion(event.currentTarget.closest('li'));
                          toggleTask(deadline.id);
                        }}
                      >
                        <Check size={14} strokeWidth={2} aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="grid h-6 w-6 shrink-0 place-items-center text-primary">
                        <ClipboardList size={18} aria-hidden="true" />
                      </span>
                    )}
                    <button
                      type="button"
                      className="flex min-h-10 min-w-0 flex-1 items-center gap-3 text-left"
                      onClick={() => onNavigate(deadline.kind === 'task' ? 'tareas' : 'notas')}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-sm font-medium text-ink">{deadline.title}</span>
                        {deadline.kind === 'evaluation' && <span className="mt-0.5 block text-xs text-muted">{deadline.course.name}</span>}
                      </span>
                      <span className="shrink-0 text-right text-xs">
                        <span className={`block font-semibold ${days < 0 ? 'text-late' : 'text-ink'}`}>{getDueLabel(days)}</span>
                        <span className="mt-0.5 block text-muted">{formatDateShort(deadline.date)}</span>
                      </span>
                      <DueMoon days={days} size={26} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-1 flex-col items-start justify-center rounded-2xl bg-soft p-5">
              <p className="text-sm leading-relaxed text-muted">No tienes plazos próximos. Puedes añadir una tarea cuando quieras.</p>
              <button type="button" className="btn-secondary mt-4 inline-flex items-center gap-2 text-sm" onClick={() => onNavigate('tareas')}>
                <Plus size={15} strokeWidth={1.5} aria-hidden="true" /> Añadir tarea
              </button>
            </div>
          )}
        </section>
    ),
    racha: state.habits.length > 0 && (
        <section className="card flex flex-col justify-center bg-primary-soft">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl text-ink">Racha actual</h2>
              <p className="flex items-baseline gap-2 text-ink">
                <span className="font-serif text-5xl">{currentStreak}</span>
                <span className="text-sm">{currentStreak === 1 ? 'día' : 'días'}</span>
              </p>
            </div>
            <div className="mb-2 mt-5 flex items-center justify-between text-sm text-ink">
              <span>Hábitos de hoy</span>
              <span>{completedHabits} de {todayHabits.length}</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-surface"
              role="progressbar"
              aria-label="Hábitos completados hoy"
              aria-valuenow={habitProgress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${habitProgress}%` }} />
            </div>
          </section>
    ),
    consejo: <section className="card flex flex-col justify-center sm:!p-7">{daily}</section>,
    habitos: state.habits.length > 0 && (
        <section className="card flex flex-col">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="section-eyebrow">Pequeños pasos</p>
              <h2 className="mt-1 text-2xl text-ink">Hábitos de hoy</h2>
            </div>
            <button type="button" className="text-sm font-medium text-primary" onClick={() => onNavigate('habitos')}>
              Ver todos
            </button>
          </div>
          {todayHabits.length ? (
            <div className="grid flex-1 gap-2 sm:grid-cols-2">
              {todayHabits.slice(0, 4).map((habit) => (
                <button
                  type="button"
                  key={habit.id}
                  onClick={(event) => {
                    if (!habit.completed) animateCompletion(event.currentTarget);
                    toggleHabitToday(habit.id);
                  }}
                  className="flex items-center gap-3 rounded-2xl border border-token p-3 text-left transition-colors hover-surface"
                >
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${habit.completed ? 'bg-primary-soft text-primary' : 'bg-soft text-muted'}`}>
                    {habit.completed ? <Check size={19} strokeWidth={1.5} aria-label="Completado" /> : <HabitMark value={habit.icon} size={19} />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{habit.name}</span>
                  <span className="sr-only">{habit.completed ? 'Completado hoy' : 'Pendiente hoy'}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-start justify-center rounded-2xl bg-soft p-5">
              <p className="text-sm leading-relaxed text-muted">Todavía no tienes hábitos en tu rutina.</p>
              <button type="button" className="btn-secondary mt-4 inline-flex items-center gap-2 text-sm" onClick={() => onNavigate('habitos')}>
                <Plus size={15} strokeWidth={1.5} aria-hidden="true" /> Crear un hábito
              </button>
            </div>
          )}
        </section>
    ),
    frase: phrase && (
        <section className="card flex min-h-56 flex-col justify-between bg-surface-2">
          <div>
            <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-2xl bg-surface/80 text-primary">
              <Heart size={20} strokeWidth={1.5} aria-hidden="true" />
            </div>
            <p className="section-eyebrow text-primary">Un recordatorio amable</p>
            {phrase ? (
              <p className="mt-3 font-serif text-xl italic leading-relaxed text-ink">«{phrase}»</p>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-muted">Añade una frase personal para encontrarla aquí cuando la necesites.</p>
            )}
          </div>
          <button type="button" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary" onClick={() => onNavigate('ajustes')}>
            {phrase ? 'Editar frases' : 'Añadir una frase'} <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </section>
    ),
    semana: (state.tasks.length > 0 || state.habits.length > 0) && (
        <section className="card">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="section-eyebrow">Vista semanal</p>
            <h2 className="mt-1 text-2xl text-ink">Tu progreso</h2>
          </div>
          <button type="button" className="text-sm font-medium text-primary" onClick={() => onNavigate('semana')}>
            Ver semana
          </button>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {weeklySummary.map((day) => (
            <div key={day.iso} className={`flex flex-col items-center gap-2 rounded-2xl px-1 py-3 text-center ${day.iso === today ? 'bg-primary-soft' : 'bg-soft'}`}>
              <span className="text-xs font-medium text-ink">{day.label}</span>
              <DueMoon lit={day.total ? day.done / day.total : 0} size={44} className="habit-moon" />
              <span className="text-xs text-ink">{day.total ? <>{day.done}<span className="sr-only"> de {day.total} hechos</span><span aria-hidden="true">/{day.total}</span></> : 'libre'}</span>
            </div>
          ))}
        </div>
      </section>
    ),
    musica: (
        <section className="card flex flex-wrap items-center gap-4">
        <button type="button" className="btn-primary grid h-14 w-14 shrink-0 place-items-center !rounded-full !p-0" onClick={() => (player.current ? player.toggle() : player.play(music))} aria-label={`${player.playing ? 'Pausar' : 'Reproducir'} ${music.titulo}`}>
          {player.playing ? <Pause size={22} aria-hidden="true" /> : <Play size={22} aria-hidden="true" />}
        </button>
        <div className="min-w-0 flex-1 basis-40">
          <h2 className="truncate text-xl text-ink">{music.titulo}</h2>
          <p className="truncate text-sm text-muted">{music.artista || 'Tu música'}</p>
        </div>
        <button type="button" className="btn-secondary text-sm" onClick={() => onNavigate('canciones')}>Abrir tu música</button>
      </section>
    ),
  };

  const isWide = (id: HomeBlock) => HOME_BLOCKS.some((block) => block.id === id && block.wide);
  const visibleBlocks = layout.order.filter((id) => !layout.hidden.includes(id) && blocks[id]);
  const halves = visibleBlocks.filter((id) => !isWide(id));
  /** Si los bloques de media fila son impares, el último ocupa la fila entera para no dejar un hueco. */
  const loneBlock = halves.length % 2 ? halves[halves.length - 1] : undefined;

  return (
    <div className="animate-fade-in">
      <header className="home-hero mb-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex flex-col justify-center p-6 sm:p-9">
          <p className="outlook-soft text-sm">{dateLabel}</p>
          <h1 className="mt-2">{getGreetingInLima()}{name && `, ${name}`}</h1>
          <p className="mt-4 max-w-md text-base leading-relaxed">
            {nextDeadline
              ? <>{getDueLabel(nextDays)} tienes <strong className="font-semibold">{nextDeadline.title}</strong>.</>
              : 'No tienes fechas próximas. Hoy el tiempo es tuyo.'}
          </p>
          {lateCount > 0 && (
            <p className="outlook-late mt-1 text-sm font-medium">
              {lateCount === 1 ? 'Hay 1 tarea atrasada.' : `Hay ${lateCount} tareas atrasadas.`}
            </p>
          )}
          {todayTotal > 0 && (
            <p className="outlook-soft mt-1 text-sm">
              {todayDone === todayTotal ? 'Completaste todo lo de hoy: el campus está encendido.' : `Llevas ${todayDone} de ${todayTotal} por hoy. Cada avance enciende ventanas.`}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" className="btn-night is-lit" onClick={() => onNavigate('tareas')}>Ver mis plazos</button>
            {dueCards > 0 && (
              <button type="button" className="btn-night" onClick={onReviewCards}>
                <Layers size={16} aria-hidden="true" /> {dueCards === 1 ? 'Repasar 1 tarjeta' : `Repasar ${dueCards} tarjetas`}
              </button>
            )}
            <button type="button" className="btn-night" onClick={() => onNavigate('ajustes')}>
              <Palette size={16} aria-hidden="true" /> Cambiar tema
            </button>
            {hasData && <button type="button" className="btn-night" aria-expanded={customizing} onClick={() => setCustomizing((value) => !value)}><LayoutDashboard size={16} aria-hidden="true" /> Personalizar</button>}
          </div>
        </div>
        <CampusScene days={nextDays} theme={activeTheme} emblem={getEmblem(career)} progress={todayTotal ? todayDone / todayTotal : 0} />
      </header>

      {showInstallCard && (
        <aside className="card mb-5 flex flex-wrap items-center justify-between gap-4 bg-primary-soft !p-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-primary">
              <Download size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-ink">Lleva tu espacio contigo</h2>
              <p className="mt-1 text-xs text-muted">Instala JurisPlanner para abrirlo desde tu pantalla de inicio.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-primary !px-4 !py-2 text-sm" onClick={onInstall}>Instalar app</button>
            <button type="button" className="grid h-9 w-9 place-items-center rounded-full text-muted hover-surface" onClick={onDismissInstallCard} aria-label="Cerrar aviso de instalación">
              <X size={17} aria-hidden="true" />
            </button>
          </div>
        </aside>
      )}

      {customizing && hasData && <HomeCustomizer layout={layout} onChange={(homeLayout) => updateSettings({ homeLayout })} onClose={() => setCustomizing(false)} />}

      {!hasData ? (
        <div className="grid gap-5 lg:grid-cols-12">
          <section className="card sm:!p-7 lg:col-span-7">
            <h2 className="text-3xl text-ink">Empieza hoy</h2>
            <p className="mt-2 text-sm text-muted">Elige por dónde quieres empezar.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                { label: 'Añadir tarea', tab: 'tareas' as const, icon: Plus },
                { label: 'Preparar un examen', tab: 'estudio' as const, icon: GraduationCap },
                { label: 'Crear hábito', tab: 'habitos' as const, icon: Sprout },
                { label: 'Ver mi semana', tab: 'semana' as const, icon: CalendarDays },
              ].map((shortcut) => (
                <button type="button" key={shortcut.tab} onClick={() => onNavigate(shortcut.tab)} className="flex items-center justify-between gap-3 rounded-2xl border border-token bg-soft px-4 py-5 text-left transition-colors hover-surface">
                  <span className="text-sm font-medium text-ink">{shortcut.label}</span>
                  <shortcut.icon size={18} className="shrink-0 text-primary" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
          <section className="card flex flex-col justify-center bg-surface-2 sm:!p-7 lg:col-span-5">
            {daily}
          </section>
        </div>
      ) : (
        <div className="home-blocks">
          {visibleBlocks.map((id) => (
            <div key={id} data-wide={isWide(id) || id === loneBlock}>{blocks[id]}</div>
          ))}
        </div>
      )}
      {!hasData && <div className="mt-5">{blocks.musica}</div>}
    </div>
  );
}
