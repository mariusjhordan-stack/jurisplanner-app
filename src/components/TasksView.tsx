import { useState } from 'react';
import { Check, ChevronRight, ClipboardList, Columns3, List, Pencil, Plus, Repeat, Timer, X } from 'lucide-react';
import { useApp, useAppActions } from '../context/AppContext';
import EmptyScene from './EmptyScene';
import type { Task } from '../types';
import { formatDateLong, formatDateShort, getToday } from '../utils/dates';
import {
  compareTasksByDueDate,
  DEADLINE_GROUPS,
  getDaysUntil,
  getDeadlines,
  getDueLabel,
  type Deadline,
} from '../utils/deadlines';
import { getRepeatLabel } from '../utils/repeat';
import PageHeader from './PageHeader';
import { getCourseColorStyle } from '../utils/courseColors';
import { FocusWidget } from './FocusView';
import type { FocusTimerController } from '../hooks/useFocusTimer';
import AddToCalendarButton from './AddToCalendarButton';
import DeadlineOutlook from './DeadlineOutlook';
import DueMoon from './DueMoon';
import TaskForm, { type TaskDraft } from './TaskForm';
import { animateCompletion } from '../utils/completionAnimation';

type EvaluationDeadline = Extract<Deadline, { kind: 'evaluation' }>;
type Row = { kind: 'task'; date: string | null; task: Task } | EvaluationDeadline;
type Filter = 'all' | 'pending' | 'done';

interface TasksViewProps {
  timer: FocusTimerController;
  onOpenFocus: () => void;
  onOpenNotes: () => void;
}

function DueInfo({ date, today }: { date: string; today: string }) {
  const days = getDaysUntil(date, today);
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <DueMoon days={days} size={20} />
      <span className={`font-semibold ${days < 0 ? 'text-late' : 'text-ink'}`}>{getDueLabel(days)}</span>
      <span className="text-muted">{formatDateShort(date)}</span>
    </span>
  );
}

export default function TasksView({ timer, onOpenFocus, onOpenNotes }: TasksViewProps) {
  const { state } = useApp();
  const { addTask, updateTask, toggleTask, deleteTask } = useAppActions();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [viewMode, setViewMode] = useState<'list' | 'columns'>('list');
  const today = getToday();

  const deadlines = getDeadlines(state, today);
  const pendingTasks = state.tasks.filter((task) => !task.completed).sort(compareTasksByDueDate);
  const evaluations = deadlines.filter((item): item is EvaluationDeadline => item.kind === 'evaluation');
  const matchesDay = (date: string | null) => !selectedDay || date === selectedDay;

  const pendingRows: Row[] = filter === 'done' ? [] : [
    ...pendingTasks.map((task): Row => ({ kind: 'task', date: task.dueDate || null, task })),
    ...evaluations,
  ]
    .filter((row) => matchesDay(row.date))
    .sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'));
  const doneRows: Row[] = filter === 'pending' ? [] : state.tasks
    .filter((task) => task.completed && matchesDay(task.dueDate))
    .sort((a, b) => compareTasksByDueDate(b, a))
    .map((task) => ({ kind: 'task', date: task.dueDate || null, task }));
  const isEmpty = pendingRows.length + doneRows.length === 0;

  const openForm = () => {
    setEditingId(null);
    setShowForm(true);
  };

  const selectDay = (date: string | null) => {
    setSelectedDay(date);
    setShowForm(false);
    setEditingId(null);
  };

  const handleAdd = (draft: TaskDraft) => {
    addTask({ ...draft, completed: false });
    if (selectedDay && draft.dueDate !== selectedDay) setSelectedDay(null);
    if (filter === 'done') setFilter('all');
    setShowForm(false);
  };

  const renderRow = (row: Row) => {
    if (row.kind === 'evaluation') {
      return (
        <li key={`evaluation-${row.id}`} className="task-row">
          <span className="grid h-6 w-6 shrink-0 place-items-center text-primary">
            <ClipboardList size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="break-words text-[15px] font-medium text-ink">{row.title}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <DueInfo date={row.date} today={today} />
              <span className="tag !px-2.5 !py-1" style={getCourseColorStyle(row.course.color, row.course.id)}>{row.course.name}</span>
            </div>
          </div>
          <button type="button" onClick={onOpenNotes} className="min-h-10 shrink-0 px-2 text-sm font-medium text-primary">
            Ver en Notas
          </button>
        </li>
      );
    }

    const { task } = row;
    if (editingId === task.id) {
      return (
        <li key={task.id} className="p-4 sm:p-5">
          <TaskForm
            tags={state.tags}
            task={task}
            onSave={(draft) => {
              updateTask({ ...task, ...draft });
              if (selectedDay && draft.dueDate !== selectedDay) setSelectedDay(null);
              setEditingId(null);
            }}
            onCancel={() => setEditingId(null)}
            onDelete={() => {
              deleteTask(task.id);
              setEditingId(null);
            }}
          />
        </li>
      );
    }

    const tag = state.tags.find((item) => item.id === task.tagId);
    const late = !task.completed && Boolean(task.dueDate) && task.dueDate! < today;
    return (
      <li key={task.id} className="task-row">
        <button
          type="button"
          onClick={(event) => {
            if (!task.completed) animateCompletion(event.currentTarget.closest('li'));
            toggleTask(task.id);
          }}
          aria-label={task.completed ? `Marcar ${task.title} como pendiente` : `Completar ${task.title}`}
          aria-pressed={task.completed}
          className={`task-check ${task.completed ? 'is-done' : ''}`}
        >
          <Check size={14} strokeWidth={2} aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <p className={`break-words text-[15px] font-medium ${task.completed ? 'text-muted line-through' : 'text-ink'}`}>
            {task.title}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 empty:hidden">
            {task.dueDate && (task.completed
              ? <span className="text-xs text-muted">{formatDateShort(task.dueDate)}</span>
              : <DueInfo date={task.dueDate} today={today} />)}
            {tag && <span className="tag !px-2.5 !py-1" style={getCourseColorStyle(tag.color, tag.id)}>{tag.name}</span>}
            {!task.completed && task.priority === 'alta' && <span className="text-xs font-medium text-primary">Prioridad alta</span>}
            {!task.completed && getRepeatLabel(task.repeat) && <span className="inline-flex items-center gap-1 text-xs text-muted"><Repeat size={13} aria-hidden="true" />{getRepeatLabel(task.repeat)}</span>}
            {late && (
              <button type="button" className="choice" onClick={() => updateTask({ ...task, dueDate: today })}>
                Pasar a hoy
              </button>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {task.dueDate && !task.completed && <AddToCalendarButton compact entry={{ kind: 'task', task }} />}
          <button
            type="button"
            onClick={() => {
              setShowForm(false);
              setEditingId(task.id);
            }}
            className="grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover-surface"
            aria-label={`Editar ${task.title}`}
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
        </div>
      </li>
    );
  };

  const renderGroup = (id: string, title: string, rows: Row[]) => (
    <section key={id} aria-labelledby={`group-${id}`}>
      <h2 id={`group-${id}`} className={`mb-2 flex items-baseline gap-2 px-1 text-xl ${id === 'late' ? 'text-late' : 'text-ink'}`}>
        {title}
        <span className="font-sans text-sm tracking-normal text-muted">{rows.length}</span>
      </h2>
      <ul className="task-list">{rows.map(renderRow)}</ul>
    </section>
  );

  const groups = DEADLINE_GROUPS
    .map((group) => ({
      ...group,
      rows: pendingRows.filter((row) => group.matches(row.date ? getDaysUntil(row.date, today) : null)),
    }))
    .filter((group) => group.rows.length > 0);

  return (
    <div className="animate-fade-in mx-auto w-full max-w-[1040px]">
      <PageHeader scene="tareas"
        title="Tareas y plazos"
        subtitle="La luna se llena a medida que se acerca cada fecha límite."
        action={(
          <button type="button" onClick={() => (showForm ? setShowForm(false) : openForm())} aria-expanded={showForm} className="btn-primary inline-flex items-center gap-2 text-sm">
            <Plus size={16} aria-hidden="true" /> Nueva tarea
          </button>
        )}
      >
  <DeadlineOutlook deadlines={deadlines} today={today} selectedDay={selectedDay} onSelectDay={selectDay} />
      </PageHeader>

      {showForm && (
        <div className="card mb-6 sm:!p-6">
          <TaskForm
            tags={state.tags}
            defaultDate={selectedDay ?? ''}
            onSave={handleAdd}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}

      <div className={viewMode === 'list' ? 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]' : ''}>
        <section className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(['all', 'pending', 'done'] as const).map((value) => (
                <button type="button" key={value} onClick={() => setFilter(value)} aria-pressed={filter === value} className="choice">
                  {value === 'all' ? 'Todas' : value === 'pending' ? 'Pendientes' : 'Completadas'}
                </button>
              ))}
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              {viewMode === 'columns' && (
                <button type="button" onClick={onOpenFocus} className="btn-secondary inline-flex items-center gap-2 !px-3 !py-2 text-xs">
                  <Timer size={15} aria-hidden="true" /> Ir a Enfoque
                </button>
              )}
              <div className="flex rounded-full border border-token bg-surface p-1">
                {([['list', 'Vista de lista', List], ['columns', 'Vista por columnas', Columns3]] as const).map(([mode, label, Icon]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    aria-label={label}
                    aria-pressed={viewMode === mode}
                    className={`grid h-8 w-8 place-items-center rounded-full ${viewMode === mode ? 'bg-primary-soft text-primary' : 'text-muted'}`}
                  >
                    <Icon size={16} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {selectedDay && (
            <div className="mb-4 flex items-center justify-between gap-3 px-1 text-sm">
              <p className="text-ink">Solo el {formatDateLong(selectedDay)}</p>
              <button type="button" onClick={() => selectDay(null)} className="inline-flex min-h-10 items-center gap-1.5 font-medium text-primary">
                <X size={15} aria-hidden="true" /> Ver todos los días
              </button>
            </div>
          )}

          {isEmpty ? (
            <EmptyScene
              title={selectedDay ? 'Este día está libre' : filter === 'done' ? 'Aún no hay tareas completadas' : filter === 'pending' ? 'Todo al día' : 'Un espacio para empezar'}
              action={filter !== 'done' && <button type="button" onClick={openForm} className="btn-night is-lit"><Plus size={15} aria-hidden="true" /> Añadir tarea</button>}
            >
              {filter === 'done' ? 'Las que marques como hechas aparecerán aquí.' : 'Anota algo pendiente y ponle una fecha límite.'}
            </EmptyScene>
          ) : viewMode === 'list' ? (
            <div className="space-y-7">
              {groups.map((group) => renderGroup(group.id, group.title, group.rows))}
              {doneRows.length > 0 && (filter === 'done' ? renderGroup('done', 'Completadas', doneRows) : (
                <details className="done-group">
                  <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-1 text-sm font-medium text-muted">
                    <ChevronRight size={16} aria-hidden="true" /> Completadas ({doneRows.length})
                  </summary>
                  <ul className="task-list mt-2">{doneRows.map(renderRow)}</ul>
                </details>
              ))}
            </div>
          ) : (
            <div className="grid items-start gap-5 md:grid-cols-2">
              {pendingRows.length > 0 && renderGroup('pending', 'Pendientes', pendingRows)}
              {doneRows.length > 0 && renderGroup('done', 'Completadas', doneRows)}
            </div>
          )}
        </section>

        {viewMode === 'list' && <FocusWidget timer={timer} onOpenFocus={onOpenFocus} />}
      </div>
    </div>
  );
}
