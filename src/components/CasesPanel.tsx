import { useState, type FormEvent } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useApp, useAppActions } from '../context/AppContext';
import type { CaseBrief } from '../types';
import { getCourseColorStyle } from '../utils/courseColors';
import type { GradeCourse } from '../utils/gradebook';
import EmptyScene from './EmptyScene';
import GrowingField from './GrowingField';

const SECTIONS = [
  { key: 'facts', label: 'Hechos', help: '¿Qué pasó y entre quiénes?' },
  { key: 'issue', label: 'Problema jurídico', help: '¿Qué pregunta debía resolver el tribunal?' },
  { key: 'ruling', label: 'Fallo y fundamentos', help: '¿Qué decidió y por qué?' },
  { key: 'opinion', label: 'Mi opinión', help: '¿Estás de acuerdo?' },
] as const;

function emptyCase(): CaseBrief {
  return { id: uuidv4(), title: '', reference: '', courseId: null, facts: '', issue: '', ruling: '', opinion: '', updatedAt: '' };
}

export default function CasesPanel({ courses }: { courses: GradeCourse[] }) {
  const { state } = useApp();
  const { updateCollection } = useAppActions();
  const [draft, setDraft] = useState<CaseBrief | null>(null);
  const [query, setQuery] = useState('');
  const exists = draft && state.cases.some((item) => item.id === draft.id);
  const needle = query.trim().toLocaleLowerCase('es');
  const visible = state.cases
    .filter((item) => !needle || [item.title, item.reference, ...SECTIONS.map(({ key }) => item[key])].some((text) => text.toLocaleLowerCase('es').includes(needle)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!draft?.title.trim()) return;
    const saved = { ...draft, title: draft.title.trim(), reference: draft.reference.trim(), updatedAt: new Date().toISOString() };
    updateCollection((current) => ({ cases: [...current.cases.filter((item) => item.id !== saved.id), saved] }));
    setDraft(null);
  };

  if (draft) {
    return (
      <form onSubmit={save} className="card grid gap-5 sm:grid-cols-2 sm:!p-7">
        <label className="field-label !mb-0">Caso<GrowingField autoFocus required value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className="input-field mt-2 !font-normal" /></label>
        <label className="field-label !mb-0">Expediente o sentencia<GrowingField value={draft.reference} onChange={(event) => setDraft({ ...draft, reference: event.target.value })} className="input-field mt-2 !font-normal" /></label>
        <label className="field-label !mb-0 sm:col-span-2">Curso<select value={draft.courseId ?? ''} onChange={(event) => setDraft({ ...draft, courseId: event.target.value || null })} className="input-field mt-2 !font-normal"><option value="">Sin curso</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></label>
        {SECTIONS.map(({ key, label, help }) => (
          <label key={key} className="field-label !mb-0">{label}<span className="block text-sm font-normal text-muted">{help}</span><textarea value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} className="input-field mt-2 min-h-36 !font-normal" /></label>
        ))}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button type="submit" className="btn-primary text-sm">Guardar ficha</button>
          <button type="button" className="btn-secondary text-sm" onClick={() => setDraft(null)}>Cancelar</button>
          {exists && <button type="button" className="ml-auto min-h-10 px-3 text-sm font-medium text-late" onClick={() => { updateCollection((current) => ({ cases: current.cases.filter((item) => item.id !== draft.id) })); setDraft(null); }}>Eliminar ficha</button>}
        </div>
      </form>
    );
  }

  if (!state.cases.length) {
    return <EmptyScene title="Tu archivo de casos" action={<button type="button" className="btn-night is-lit" onClick={() => setDraft(emptyCase())}><Plus size={16} aria-hidden="true" /> Crear primera ficha</button>}>Resume cada sentencia en cuatro partes: hechos, problema jurídico, fallo y tu opinión.</EmptyScene>;
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-3">
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar en tus casos" aria-label="Buscar en tus casos" className="input-field min-w-0 flex-1 basis-52" />
        <button type="button" className="btn-primary inline-flex items-center gap-2 text-sm" onClick={() => setDraft(emptyCase())}><Plus size={16} aria-hidden="true" /> Nueva ficha</button>
      </div>
      {!visible.length && <p className="text-sm text-muted">Ningún caso contiene «{query.trim()}».</p>}
      <div className="space-y-4">
        {visible.map((item) => {
          const course = courses.find((option) => option.id === item.courseId);
          return (
            <details key={item.id} className="case-file">
              <summary>
                <span className="min-w-0 flex-1"><span className="block break-words font-serif text-xl text-ink">{item.title}</span>{item.reference && <span className="mt-0.5 block text-sm text-muted">{item.reference}</span>}</span>
                {course && <span className="tag" style={getCourseColorStyle(course.color, course.id)}>{course.name}</span>}
              </summary>
              <div className="grid gap-x-8 gap-y-5 border-t border-token p-5 md:grid-cols-2">
                {SECTIONS.filter(({ key }) => item[key].trim()).map(({ key, label }) => <section key={key}><h3 className="text-base text-primary">{label}</h3><p className="mt-1 whitespace-pre-line break-words text-[15px] leading-relaxed text-ink">{item[key]}</p></section>)}
                <button type="button" className="btn-secondary inline-flex w-fit items-center gap-2 text-sm" onClick={() => setDraft(item)}><Pencil size={15} aria-hidden="true" /> Editar ficha</button>
              </div>
            </details>
          );
        })}
      </div>
    </>
  );
}
