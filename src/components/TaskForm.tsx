import { useId, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import type { Tag, Task } from '../types';
import { REPEAT_OPTIONS } from '../utils/repeat';
import DueDatePicker from './DueDatePicker';
import GrowingField from './GrowingField';

export type TaskDraft = Pick<Task, 'title' | 'dueDate' | 'priority' | 'tagId' | 'repeat'>;

interface TaskFormProps {
  tags: Tag[];
  task?: Task;
  defaultDate?: string;
  onSave: (draft: TaskDraft) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

const PRIORITIES: { value: Task['priority']; label: string }[] = [
  { value: 'baja', label: 'Baja' },
  { value: 'media', label: 'Media' },
  { value: 'alta', label: 'Alta' },
];

export default function TaskForm({ tags, task, defaultDate = '', onSave, onCancel, onDelete }: TaskFormProps) {
  const id = useId();
  const [title, setTitle] = useState(task?.title ?? '');
  const [dueDate, setDueDate] = useState(task ? task.dueDate ?? '' : defaultDate);
  const [priority, setPriority] = useState<Task['priority']>(task?.priority ?? 'media');
  const [tagId, setTagId] = useState(tags.some((tag) => tag.id === task?.tagId) ? task!.tagId : '');

  const [repeat, setRepeat] = useState(task?.repeat ?? '');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    onSave({ title: title.trim(), dueDate: dueDate || null, priority, tagId: tagId || 'personal', repeat: (dueDate && REPEAT_OPTIONS.find(([value]) => value === repeat)?.[0]) || undefined });
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(event) => event.key === 'Escape' && onCancel()}
      className="space-y-5"
      aria-label={task ? `Editar ${task.title}` : 'Nueva tarea'}
    >
      <div>
        <label className="field-label" htmlFor={`${id}-title`}>Tarea</label>
        <GrowingField
          id={`${id}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="¿Qué necesitas hacer?"
          className="input-field"
          autoFocus
          required
        />
      </div>

      <DueDatePicker value={dueDate} onChange={setDueDate} />

      {dueDate && (
        <div className="sm:max-w-xs">
          <label className="field-label" htmlFor={`${id}-repeat`}>Se repite</label>
          <select id={`${id}-repeat`} value={repeat} onChange={(event) => setRepeat(event.target.value)} className="input-field !py-2.5">
            <option value="">No se repite</option>
            {REPEAT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          {repeat && <p className="mt-1.5 text-sm text-muted">Al completarla aparecerá la siguiente.</p>}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <fieldset className="min-w-0">
          <legend className="field-label">Prioridad</legend>
          <div className="flex gap-2">
            {PRIORITIES.map((item) => (
              <button
                key={item.value}
                type="button"
                className="choice flex-1"
                aria-pressed={priority === item.value}
                onClick={() => setPriority(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="min-w-0">
          <label className="field-label" htmlFor={`${id}-tag`}>Curso o etiqueta</label>
          <select id={`${id}-tag`} value={tagId} onChange={(event) => setTagId(event.target.value)} className="input-field !py-2.5">
            <option value="">Sin etiqueta</option>
            {tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className="btn-primary text-sm" disabled={!title.trim()}>
          {task ? 'Guardar cambios' : 'Guardar tarea'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary text-sm">Cancelar</button>
        {onDelete && (
          <button type="button" onClick={onDelete} className="ml-auto inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-late">
            <Trash2 size={16} aria-hidden="true" /> Eliminar
          </button>
        )}
      </div>
    </form>
  );
}
