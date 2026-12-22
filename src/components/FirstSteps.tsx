import { ArrowRight, Check, X } from 'lucide-react';
import { useApp, useAppActions } from '../context/AppContext';
import type { NavTab } from '../types';
import DueMoon from './DueMoon';

/** Guía de los primeros días. Se marca sola y desaparece al completarse. */
export default function FirstSteps({ onNavigate, onOpenSchedule }: { onNavigate: (tab: NavTab) => void; onOpenSchedule: () => void }) {
  const { state } = useApp();
  const { updateSettings } = useAppActions();
  const steps = [
    { label: 'Añade tus cursos', detail: 'Uno por uno o pega la lista.', done: state.tags.some((tag) => !tag.isPersonal), open: () => onNavigate('cursos') },
    { label: 'Arma tu horario', detail: 'Verás aquí tu próxima clase.', done: state.scheduleClasses.length > 0, open: onOpenSchedule },
    { label: 'Anota tu primera tarea', detail: 'Con fecha, la luna se llena al acercarse.', done: state.tasks.length > 0, open: () => onNavigate('tareas') },
    { label: 'Crea un hábito', detail: 'Algo pequeño para cada día.', done: state.habits.length > 0, open: () => onNavigate('habitos') },
  ];
  const done = steps.filter((step) => step.done).length;
  if (state.settings.guideHidden || done === steps.length) return null;
  const next = steps.findIndex((step) => !step.done);

  return (
    <section className="card mb-5 sm:!p-6" aria-labelledby="guide-title">
      <div className="flex items-center gap-4">
        <DueMoon lit={done / steps.length} size={48} className="habit-moon" />
        <div className="min-w-0 flex-1">
          <h2 id="guide-title" className="text-2xl text-ink">Empieza hoy</h2>
          <p className="mt-1 text-sm text-muted">{done} de {steps.length} listos</p>
        </div>
        <button type="button" className="icon-button self-start" onClick={() => updateSettings({ guideHidden: true })} aria-label="Ocultar guía"><X size={17} aria-hidden="true" /></button>
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {steps.map((step, index) => (
          <li key={step.label}>
            <button type="button" onClick={step.open} className={`flex h-full w-full items-center gap-3 rounded-2xl border p-3 text-left hover-surface ${index === next ? 'border-primary' : 'border-token'}`}>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${step.done ? 'bg-primary text-on-primary' : 'bg-soft text-ink'}`}>{step.done ? <Check size={16} aria-label="Listo" /> : <span className="text-sm">{index + 1}</span>}</span>
              <span className="min-w-0 flex-1"><span className={`block text-sm font-medium ${step.done ? 'text-muted line-through' : 'text-ink'}`}>{step.label}</span><span className="block text-sm text-muted">{step.detail}</span></span>
              {index === next && <ArrowRight size={17} className="shrink-0 text-primary" aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
