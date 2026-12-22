import { useState } from 'react';
import {
  Apple,
  BookOpen,
  Droplets,
  Flame,
  Flower2,
  MoonStar,
  Music2,
  Pencil,
  Pill,
  Sprout,
  Star,
  Target,
  PersonStanding,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import { useApp, useAppActions } from '../context/AppContext';
import { formatDateLong, getTodayInLima, getStreakCount, getWeekDates } from '../utils/dates';
import { addDays } from '../utils/deadlines';
import EmptyScene from './EmptyScene';
import HabitWeek from './HabitWeek';
import PageHeader from './PageHeader';
import HabitMark from './HabitMark';
import EditDelete from './EditDelete';
import type { Habit } from '../types';
import { animateCompletion } from '../utils/completionAnimation';

const HABIT_ICONS: { name: string; icon: LucideIcon }[] = [
  { name: 'Star', icon: Star },
  { name: 'Droplets', icon: Droplets },
  { name: 'BookOpen', icon: BookOpen },
  { name: 'PersonStanding', icon: PersonStanding },
  { name: 'Wind', icon: Wind },
  { name: 'MoonStar', icon: MoonStar },
  { name: 'Music2', icon: Music2 },
  { name: 'Apple', icon: Apple },
  { name: 'Pencil', icon: Pencil },
  { name: 'Flower2', icon: Flower2 },
  { name: 'Pill', icon: Pill },
  { name: 'Target', icon: Target },
];

const SUGGESTED_HABITS = [
  { name: 'Tomar agua', icon: 'Droplets' },
  { name: 'Dormir bien', icon: 'MoonStar' },
  { name: 'Caminar', icon: 'PersonStanding' },
  { name: 'Leer un rato', icon: 'BookOpen' },
  { name: 'Estirar', icon: 'Wind' },
];

export default function HabitsView() {
  const { state } = useApp();
  const { toggleHabitToday, addHabit, updateHabit, deleteHabit } = useAppActions();
  const [editing, setEditing] = useState<Habit | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Star');

  const today = getTodayInLima();
  const historyStart = addDays(getWeekDates(today)[0], -28);
  const history = Array.from({ length: 35 }, (_, index) => addDays(historyStart, index));

  const openForm = (habit: Habit | null) => {
    setEditing(habit);
    setName(habit?.name ?? '');
    setIcon(habit?.icon ?? 'Star');
    setShowForm(true);
    if (habit) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleDay = (date: string) => setEditing((habit) => habit && {
    ...habit,
    completedDates: habit.completedDates.includes(date) ? habit.completedDates.filter((item) => item !== date) : [...habit.completedDates, date].sort(),
  });

  const handleSave = () => {
    if (!name.trim()) return;
    if (editing) updateHabit({ ...editing, name: name.trim(), icon });
    else addHabit({ name: name.trim(), icon });
    setShowForm(false);
    setEditing(null);
  };

  const removeHabit = (habit: Habit) => {
    if (habit.completedDates.length && !window.confirm(`¿Eliminar «${habit.name}» y sus ${habit.completedDates.length} días marcados?`)) return;
    deleteHabit(habit.id);
    if (editing?.id === habit.id) setShowForm(false);
  };

  return (
    <div className="animate-fade-in mx-auto w-full max-w-[960px]">
      <PageHeader scene="habitos"
        title="Hábitos"
        subtitle="Pequeños pasos que se sienten bien."
        action={(
          <button type="button" onClick={() => (showForm && !editing ? setShowForm(false) : openForm(null))} className="btn-primary inline-flex items-center gap-2 text-sm">
            <Sprout size={16} strokeWidth={1.5} aria-hidden="true" /> Nuevo hábito
          </button>
        )}
      >
        {state.habits.length > 0 && <HabitWeek habits={state.habits} today={today} />}
      </PageHeader>

      {/* Add form */}
      {showForm && (
        <div className="card mb-4 animate-fade-in space-y-4">
          <h2 className="text-xl text-ink">{editing ? 'Editar hábito' : 'Nuevo hábito'}</h2>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del hábito..."
            className="input-field"
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            aria-label="Nombre del hábito"
          />
          <div>
            <p className="mb-2 text-xs text-muted">Icono:</p>
            <div className="flex flex-wrap gap-2">
              {HABIT_ICONS.map(({ name, icon: Icon }) => (
                <button
                  type="button"
                  key={name}
                  onClick={() => setIcon(name)}
                  aria-label={`Usar icono ${name}`}
                  aria-pressed={icon === name}
                  className={`grid h-10 w-10 place-items-center rounded-xl transition-colors ${
                    icon === name ? 'bg-primary-soft text-primary ring-1 ring-token' : 'bg-soft text-muted hover:text-primary'
                  }`}
                >
                  <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
          {editing && (
            <fieldset>
              <legend className="mb-2 text-sm text-ink">Corrige los días cumplidos</legend>
              <div className="grid max-w-sm grid-cols-7 gap-1.5">
                {history.filter((date) => date <= today).map((date) => (
                  <button key={date} type="button" className="habit-day-button" aria-pressed={editing.completedDates.includes(date)} aria-label={formatDateLong(date)} onClick={() => toggleDay(date)}>{Number(date.slice(8))}</button>
                ))}
              </div>
            </fieldset>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={handleSave} className="btn-primary text-sm">{editing ? 'Guardar cambios' : 'Guardar hábito'}</button>
            <button onClick={() => setShowForm(false)} className="btn-secondary text-sm">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Habits list */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 stagger-children">
        {state.habits.map((habit) => {
          const completedToday = habit.completedDates.includes(today);
          const streak = getStreakCount(habit.completedDates);

          return (
            <div key={habit.id} className="card group flex flex-wrap items-center gap-4">
              <button
                onClick={(event) => {
                  if (!completedToday) animateCompletion(event.currentTarget.closest('.card'));
                  toggleHabitToday(habit.id);
                }}
                aria-label={`${completedToday ? 'Desmarcar' : 'Completar'} ${habit.name}`}
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition-all duration-300 ${
                  completedToday
                    ? 'bg-primary text-on-primary'
                    : 'bg-primary-soft text-primary'
                }`}
              >
                <HabitMark value={habit.icon} size={22} />
              </button>

              <div className="flex-1 min-w-0">
                <p className={`font-medium text-sm ${
                  completedToday
                    ? 'text-primary'
                    : 'text-ink'
                } break-words`}>
                  {habit.name}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  {completedToday && <span className="text-xs font-medium text-primary">Hecho hoy</span>}
                  {streak > 0 && (
                    <span className="text-xs text-primary flex items-center gap-1">
                      <Flame className={streak >= 3 ? 'streak-fire' : ''} size={14} aria-hidden="true" />
                      {streak} día{streak !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>

              <EditDelete name={habit.name} onEdit={() => openForm(habit)} onDelete={() => removeHabit(habit)} />
              <div
                role="img"
                className="grid w-full grid-cols-7 gap-1.5"
                aria-label={`${history.filter((date) => habit.completedDates.includes(date)).length} días cumplidos en las últimas cinco semanas`}
              >
                {history.map((date) => (
                  <i
                    key={date}
                    className={`habit-day ${habit.completedDates.includes(date) ? 'is-done' : ''} ${date === today ? 'is-today' : ''} ${date > today ? 'is-future' : ''}`}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {state.habits.length === 0 && (
        <EmptyScene
          title="Empieza con algo pequeño"
          action={(
            <>
              {SUGGESTED_HABITS.map((suggestion) => (
                <button type="button" key={suggestion.name} onClick={() => addHabit(suggestion)} className="btn-night">{suggestion.name}</button>
              ))}
              <button type="button" className="btn-night is-lit" onClick={() => openForm(null)}>Crear uno propio</button>
            </>
          )}
        >
          Elige uno y márcalo cada día. La luna de la semana se irá llenando.
        </EmptyScene>
      )}
    </div>
  );
}
