import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useApp, useAppActions } from '../context/AppContext';
import { LOCUCIONES } from '../data/locuciones';
import type { GradeCourse } from '../utils/gradebook';
import { MASTERED_BOX, reviewCard } from '../utils/studyPlan';
import EditDelete from './EditDelete';
import EmptyScene from './EmptyScene';

const EMPTY = { id: '', front: '', back: '', courseId: '' };

export default function FlashcardsPanel({ today, courses }: { today: string; courses: GradeCourse[] }) {
  const { state } = useApp();
  const { updateCollection } = useAppActions();
  const [form, setForm] = useState<typeof EMPTY | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const cards = state.flashcards;
  const due = cards.filter((card) => card.due <= today).sort((a, b) => a.due.localeCompare(b.due) || a.box - b.box);
  const current = due[0];
  const mastered = cards.filter((card) => card.box >= MASTERED_BOX).length;
  const missingLatin = !state.settings.legalTools ? [] : LOCUCIONES.filter((item) => !cards.some((card) => card.front === item.latin));

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!form?.front.trim() || !form.back.trim()) return;
    const content = { front: form.front.trim(), back: form.back.trim(), courseId: form.courseId || null };
    if (form.id) {
      updateCollection((current) => ({ flashcards: current.flashcards.map((card) => card.id === form.id ? { ...card, ...content } : card) }));
      setForm(null);
      return;
    }
    const card = { id: uuidv4(), ...content, box: 0, due: today };
    updateCollection((current) => ({ flashcards: [...current.flashcards, card] }));
    setForm({ ...EMPTY, courseId: form.courseId });
  };
  const addLatin = () => updateCollection((current) => ({
    flashcards: [...current.flashcards, ...missingLatin.map((item) => ({ id: uuidv4(), front: item.latin, back: item.meaning, courseId: null, box: 0, due: today }))],
  }));
  const answer = (knew: boolean) => {
    setFlipped(false);
    updateCollection((data) => ({ flashcards: data.flashcards.map((card) => card.id === current.id ? reviewCard(card, knew, today) : card) }));
  };

  const formView = form && (
    <form key={form.id} onSubmit={save} className="card mb-5 grid gap-4 sm:grid-cols-2">
      <h2 className="text-xl text-ink sm:col-span-2">{form.id ? 'Editar tarjeta' : 'Nueva tarjeta'}</h2>
      <label className="field-label !mb-0">Pregunta<textarea autoFocus required value={form.front} onChange={(event) => setForm({ ...form, front: event.target.value })} className="input-field mt-2 min-h-24 !font-normal" /></label>
      <label className="field-label !mb-0">Respuesta<textarea required value={form.back} onChange={(event) => setForm({ ...form, back: event.target.value })} className="input-field mt-2 min-h-24 !font-normal" /></label>
      <label className="field-label !mb-0">Curso<select value={form.courseId} onChange={(event) => setForm({ ...form, courseId: event.target.value })} className="input-field mt-2 !font-normal"><option value="">Sin curso</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></label>
      <div className="flex items-end gap-2"><button type="submit" className="btn-primary text-sm">{form.id ? 'Guardar cambios' : 'Guardar tarjeta'}</button><button type="button" className="btn-secondary text-sm" onClick={() => setForm(null)}>Listo</button></div>
    </form>
  );

  if (!cards.length) {
    return (
      <>
        {formView}
        <EmptyScene title="Aprende sin memorizar a la fuerza" action={<>{missingLatin.length > 0 && <button type="button" className="btn-night" onClick={addLatin}>Empezar con locuciones en latín</button>}<button type="button" className="btn-night is-lit" onClick={() => setForm(EMPTY)}><Plus size={16} aria-hidden="true" /> Crear tarjeta</button></>}>
          Las tarjetas que fallas vuelven pronto y las que dominas se espacian hasta 16 días.
        </EmptyScene>
      </>
    );
  }

  return (
    <>
      {reviewing && current ? (
        <div className="mb-7">
          <div className="mb-3 flex items-center justify-between text-sm text-muted"><span>{due.length === 1 ? 'Queda 1 tarjeta' : `Quedan ${due.length} tarjetas`}</span><button type="button" className="min-h-10 font-medium text-primary" onClick={() => setReviewing(false)}>Terminar</button></div>
          <button type="button" key={current.id} className={`flashcard ${flipped ? 'is-flipped' : ''}`} onClick={() => setFlipped((value) => !value)} aria-label={flipped ? 'Ver la pregunta' : 'Ver la respuesta'}>
            <span className="flashcard-face night-panel" aria-hidden={flipped}>{current.front}</span>
            <span className="flashcard-face flashcard-back" aria-hidden={!flipped}>{current.back}</span>
          </button>
          <div className="mt-4 flex justify-center gap-3">
            {flipped ? <><button type="button" className="btn-secondary min-w-32" onClick={() => answer(false)}>No la sabía</button><button type="button" className="btn-primary min-w-32" onClick={() => answer(true)}>La sabía</button></> : <button type="button" className="btn-primary" onClick={() => setFlipped(true)}>Ver respuesta</button>}
          </div>
        </div>
      ) : (
        <div className="night-panel mb-6 flex flex-wrap items-center justify-between gap-5 p-6">
          <div>
            <h2 className="text-3xl">{due.length ? `${due.length} para repasar hoy` : 'Repaso de hoy terminado'}</h2>
            <p className="outlook-soft mt-1 text-sm">{mastered} de {cards.length} dominadas</p>
          </div>
          {due.length > 0 && <button type="button" className="btn-night is-lit" onClick={() => { setFlipped(false); setReviewing(true); }}>Repasar ahora</button>}
        </div>
      )}
      {formView}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl text-ink">Todas tus tarjetas</h2>
        <div className="flex flex-wrap gap-2">
          {missingLatin.length > 0 && <button type="button" className="btn-secondary text-sm" onClick={addLatin}>Añadir latín</button>}
          {!form && <button type="button" className="btn-secondary inline-flex items-center gap-2 text-sm" onClick={() => setForm(EMPTY)}><Plus size={16} aria-hidden="true" /> Crear tarjeta</button>}
        </div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <li key={card.id} className="card flex flex-col !p-4">
            <p className="break-words font-serif text-lg leading-snug text-ink">{card.front}</p>
            <p className="mt-1 break-words text-sm text-muted">{card.back}</p>
            <div className="mt-auto flex items-center gap-1.5 pt-3">
              <span className="flex flex-1 gap-1" role="img" aria-label={`Nivel ${card.box} de ${MASTERED_BOX}`}>{Array.from({ length: MASTERED_BOX }, (_, index) => <i key={index} className={`h-1.5 w-6 rounded-full ${index < card.box ? 'bg-primary' : 'bg-soft'}`} />)}</span>
              <EditDelete name={card.front} onEdit={() => { setForm({ id: card.id, front: card.front, back: card.back, courseId: card.courseId ?? '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} onDelete={() => { updateCollection((data) => ({ flashcards: data.flashcards.filter((item) => item.id !== card.id) })); if (form?.id === card.id) setForm(null); }} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
