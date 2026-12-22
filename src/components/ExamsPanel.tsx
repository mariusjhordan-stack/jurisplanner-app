import { useState } from 'react';
import { CalendarCheck, ClipboardList, RefreshCw } from 'lucide-react';
import { useApp, useAppActions } from '../context/AppContext';
import { formatDateLong, formatDateShort } from '../utils/dates';
import { getDaysUntil, getDeadlines, getDueLabel, type Deadline } from '../utils/deadlines';
import { spreadTopics } from '../utils/studyPlan';
import DueMoon from './DueMoon';
import EmptyScene from './EmptyScene';

type Exam = Extract<Deadline, { kind: 'evaluation' }>;

export default function ExamsPanel({ today, onOpenNotes }: { today: string; onOpenNotes: () => void }) {
  const { state } = useApp();
  const { addTasks, updateTask, toggleTask } = useAppActions();
  const [planningId, setPlanningId] = useState<string | null>(null);
  const [topics, setTopics] = useState('');
  const exams = getDeadlines(state, today).filter((item): item is Exam => item.kind === 'evaluation');

  if (!exams.length) {
    return (
      <EmptyScene
        title="No tienes exámenes con fecha"
        action={<button type="button" className="btn-night is-lit" onClick={onOpenNotes}>Registrar en Notas</button>}
      >
        Registra una evaluación con su fecha y aquí verás la cuenta regresiva y tu plan de repaso.
      </EmptyScene>
    );
  }

  const createPlan = (exam: Exam) => {
    const list = topics.split('\n').map((topic) => topic.trim()).filter(Boolean);
    if (!list.length) return;
    const dates = spreadTopics(list.length, today, exam.date);
    addTasks(list.map((topic, index) => ({
      title: `Repasar: ${topic}`, completed: false, dueDate: dates[index], priority: 'media', tagId: exam.course.id, evaluationId: exam.id,
    })));
    setPlanningId(null);
    setTopics('');
  };

  return (
    <div className="space-y-5">
      {exams.map((exam) => {
        const days = getDaysUntil(exam.date, today);
        const plan = state.tasks.filter((task) => task.evaluationId === exam.id).sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
        const pending = plan.filter((task) => !task.completed);
        const late = pending.some((task) => task.dueDate && task.dueDate < today);
        const preview = spreadTopics(topics.split('\n').filter((topic) => topic.trim()).length, today, exam.date);
        return (
          <article key={exam.id} className="card overflow-hidden !p-0">
            <header className="flex flex-wrap items-center gap-5 bg-primary-soft p-5 text-ink sm:p-6">
              <DueMoon days={days} size={72} />
              <div className="min-w-0 flex-1 basis-32">
                <h2 className="break-words text-2xl">{exam.title}</h2>
                <p className="mt-1 text-sm">{exam.course.name}, {formatDateLong(exam.date)}</p>
              </div>
              {days > 1
                ? <p className="text-center"><span className="block font-serif text-5xl leading-none tabular-nums">{days}</span><span className="text-sm">días</span></p>
                : <p className="font-serif text-3xl">{getDueLabel(days)}</p>}
            </header>
            <div className="p-5 sm:p-6">
              {plan.length > 0 && (
                <>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg text-ink">Plan de repaso</h3>
                    <span className="text-sm text-muted">{plan.length - pending.length} de {plan.length} temas</span>
                  </div>
                  <div className="mb-4 h-2 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${((plan.length - pending.length) / plan.length) * 100}%` }} /></div>
                  <ul className="task-list">
                    {plan.map((task) => (
                      <li key={task.id} className="task-row !items-center">
                        <input type="checkbox" checked={task.completed} onChange={() => toggleTask(task.id)} aria-label={task.title} className="h-5 w-5 shrink-0 accent-[var(--primary)]" />
                        <span className={`min-w-0 flex-1 break-words text-sm ${task.completed ? 'text-muted line-through' : 'text-ink'}`}>{task.title.replace(/^Repasar: /, '')}</span>
                        {task.dueDate && <span className={`text-xs ${!task.completed && task.dueDate < today ? 'font-semibold text-late' : 'text-muted'}`}>{task.dueDate === today ? 'hoy' : formatDateShort(task.dueDate)}</span>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {planningId === exam.id ? (
                <div className={plan.length ? 'mt-5' : ''}>
                  <label className="field-label" htmlFor={`topics-${exam.id}`}>Temas del examen, uno por línea</label>
                  <textarea id={`topics-${exam.id}`} autoFocus value={topics} onChange={(event) => setTopics(event.target.value)} className="input-field min-h-32" />
                  {preview.length > 0 && <p className="mt-2 text-sm text-muted">Repasarás {preview.length === 1 ? 'un tema' : `${preview.length} temas`} entre {formatDateShort(preview[0])} y {formatDateShort(preview[preview.length - 1])}.</p>}
                  <div className="mt-3 flex gap-2">
                    <button type="button" className="btn-primary text-sm" disabled={!preview.length} onClick={() => createPlan(exam)}>Repartir temas</button>
                    <button type="button" className="btn-secondary text-sm" onClick={() => setPlanningId(null)}>Cancelar</button>
                  </div>
                </div>
              ) : (
                <div className={`flex flex-wrap gap-2 ${plan.length ? 'mt-4' : ''}`}>
                  <button type="button" className={`${plan.length ? 'btn-secondary' : 'btn-primary'} inline-flex items-center gap-2 text-sm`} onClick={() => { setPlanningId(exam.id); setTopics(''); }}>
                    <CalendarCheck size={16} aria-hidden="true" /> {plan.length ? 'Añadir temas' : 'Crear plan de repaso'}
                  </button>
                  {late && (
                    <button
                      type="button"
                      className="btn-secondary inline-flex items-center gap-2 text-sm"
                      onClick={() => {
                        const dates = spreadTopics(pending.length, today, exam.date);
                        pending.forEach((task, index) => updateTask({ ...task, dueDate: dates[index] }));
                      }}
                    >
                      <RefreshCw size={16} aria-hidden="true" /> Reacomodar lo pendiente
                    </button>
                  )}
                  <button type="button" className="btn-secondary inline-flex items-center gap-2 text-sm" onClick={onOpenNotes}><ClipboardList size={16} aria-hidden="true" /> Ver en Notas</button>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
