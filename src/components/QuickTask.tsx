import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useAppActions } from '../context/AppContext';
import { formatDateShort } from '../utils/dates';

/** Escribe y presiona Enter: la tarea queda en ese día. */
export default function QuickTask({ date }: { date: string }) {
  const { addTask } = useAppActions();
  const [title, setTitle] = useState('');
  return (
    <form className="quick-task" onSubmit={(event) => {
      event.preventDefault();
      if (!title.trim()) return;
      addTask({ title: title.trim(), completed: false, dueDate: date, priority: 'media', tagId: 'personal' });
      setTitle('');
    }}>
      <input value={title} maxLength={160} placeholder="Tarea" aria-label={`Nueva tarea para ${formatDateShort(date)}`} enterKeyHint="done" onChange={(event) => setTitle(event.target.value)} />
      <button type="submit" aria-label={`Añadir tarea a ${formatDateShort(date)}`}><Plus size={16} aria-hidden="true" /></button>
    </form>
  );
}
