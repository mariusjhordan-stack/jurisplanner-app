import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { BookOpen, CalendarClock, ClipboardList, FileText, Layers, ListTodo, Music2, Plus, Search, Sprout, type LucideIcon } from 'lucide-react';
import { useApp, useAppActions } from '../context/AppContext';
import type { NavTab } from '../types';
import { formatDateShort, getToday } from '../utils/dates';
import { parseQuickDate } from '../utils/quickDate';

interface Result { id: string; title: string; detail: string; icon: LucideIcon; action: () => void }

interface QuickFinderProps {
  tabs: { id: NavTab; label: string; icon: LucideIcon }[];
  onNavigate: (tab: NavTab) => void;
  onOpenCards: () => void;
  onClose: () => void;
}

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Busca en todo el espacio y crea tareas sin salir de donde estás. */
export default function QuickFinder({ tabs, onNavigate, onOpenCards, onClose }: QuickFinderProps) {
  const { state } = useApp();
  const { addTask } = useAppActions();
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  const results = useMemo(() => {
    const words = normalize(text).split(/\s+/).filter(Boolean);
    const matches = (...parts: string[]) => {
      const target = normalize(parts.join(' '));
      return words.every((word) => target.includes(word));
    };
    const sections: Result[] = tabs.filter((tab) => matches(tab.label)).map((tab) => ({ id: `tab-${tab.id}`, title: tab.label, detail: 'Sección', icon: tab.icon, action: () => onNavigate(tab.id) }));
    if (!words.length) return sections;
    const title = text.trim();
    const today = getToday();
    const found: Result[] = [
      ...state.tasks.filter((task) => matches(task.title)).sort((a, b) => Number(a.completed) - Number(b.completed)).slice(0, 6).map((task) => ({
        id: task.id, title: task.title, detail: task.completed ? 'Tarea hecha' : task.dueDate ? `Tarea, ${formatDateShort(task.dueDate)}` : 'Tarea sin fecha', icon: ListTodo, action: () => onNavigate('tareas'),
      })),
      ...state.events.filter((event) => matches(event.title)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map((event) => ({ id: event.id, title: event.title, detail: `Evento, ${formatDateShort(event.date)}`, icon: CalendarClock, action: () => onNavigate('eventos') })),
      ...state.evaluations.filter((item) => matches(item.name, state.tags.find((tag) => tag.id === item.courseId)?.name ?? '')).slice(0, 5).map((item) => ({ id: item.id, title: item.name, detail: `Evaluación, ${state.tags.find((tag) => tag.id === item.courseId)?.name ?? 'sin curso'}`, icon: ClipboardList, action: () => onNavigate('notas') })),
      ...state.tags.filter((tag) => !tag.isPersonal && matches(tag.name, tag.code ?? '')).slice(0, 5).map((tag) => ({ id: tag.id, title: tag.name, detail: 'Curso', icon: BookOpen, action: () => onNavigate('cursos') })),
      ...state.studyNotes.filter((note) => matches(note.title, note.content)).slice(0, 5).map((note) => ({ id: note.id, title: note.title, detail: 'Apunte', icon: FileText, action: () => onNavigate('notas') })),
      ...state.flashcards.filter((card) => matches(card.front, card.back)).slice(0, 4).map((card) => ({ id: card.id, title: card.front, detail: 'Tarjeta de estudio', icon: Layers, action: onOpenCards })),
      ...state.habits.filter((habit) => matches(habit.name)).slice(0, 4).map((habit) => ({ id: habit.id, title: habit.name, detail: 'Hábito', icon: Sprout, action: () => onNavigate('habitos') })),
      ...state.songs.filter((song) => matches(song.titulo, song.artista)).slice(0, 4).map((song) => ({ id: `song-${song.id}`, title: song.titulo, detail: song.artista || 'Música', icon: Music2, action: () => onNavigate('canciones') })),
    ];
    const create = (taskTitle: string, date: string, detail: string): Result => ({
      id: `create-${date}-${taskTitle.length}`, title: `Crear tarea «${taskTitle}»`, detail, icon: Plus,
      action: () => { addTask({ title: taskTitle, completed: false, dueDate: date, priority: 'media', tagId: 'personal' }); onNavigate('tareas'); },
    });
    const dated = parseQuickDate(title, today);
    const creations = [...(dated ? [create(dated.title, dated.date, `Para ${formatDateShort(dated.date)}`)] : []), create(title, today, 'Para hoy')];
    // Si escribió una fecha, lo más probable es que quiera crear la tarea.
    return dated ? [...creations, ...sections, ...found] : [...sections, ...found, ...creations];
  }, [addTask, onNavigate, onOpenCards, state, tabs, text]);

  const choose = (result: Result | undefined) => {
    if (!result) return;
    onClose();
    result.action();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = (active + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
      setActive(next);
      document.getElementById(`finder-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(results[active]);
    }
  };

  return (
    <dialog ref={dialog} className="finder" aria-label="Buscar en tu espacio" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="finder-box">
        <label className="flex items-center gap-3 border-b border-token px-4">
          <Search size={19} className="shrink-0 text-primary" aria-hidden="true" />
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls="finder-list"
            aria-activedescendant={results.length ? `finder-${active}` : undefined}
            aria-label="Buscar o crear una tarea"
            placeholder="Busca, o escribe «informe viernes»"
            className="min-h-14 min-w-0 flex-1 bg-transparent text-base text-ink outline-none"
            value={text}
            maxLength={160}
            onChange={(event) => { setText(event.target.value); setActive(0); }}
            onKeyDown={onKeyDown}
          />
          <button type="button" className="min-h-10 text-sm text-muted" onClick={onClose}>Cerrar</button>
        </label>
        <ul id="finder-list" role="listbox" aria-label="Resultados" className="max-h-[55vh] overflow-y-auto p-2">
          {results.map((result, index) => (
            <li key={result.id} id={`finder-${index}`} role="option" aria-selected={index === active} className="finder-option" onPointerMove={() => setActive(index)} onClick={() => choose(result)}>
              <result.icon size={18} className="shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{result.title}</span>
              <span className="max-w-[45%] shrink-0 truncate text-sm text-muted">{result.detail}</span>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
