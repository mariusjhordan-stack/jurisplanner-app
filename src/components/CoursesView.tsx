import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CirclePlus, ListPlus, Paperclip, Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp, useAppActions } from '../context/AppContext';
import type { Tag } from '../types';
import { COURSE_COLOR_PALETTE, getCourseColorStyle } from '../utils/courseColors';
import { getLawCourses, LAW_CYCLES, parseCourseList } from '../utils/courses';
import { getCourseFiles, type CourseFile } from '../utils/courseFiles';
import CourseFiles from './CourseFiles';
import EditDelete from './EditDelete';
import EmptyScene from './EmptyScene';
import PageHeader from './PageHeader';
import GrowingField from './GrowingField';

type Panel = { kind: 'course'; tag: Tag | null } | { kind: 'list' } | null;
const MAX_CYCLE = 20;
const countFiles = (count: number) => (count === 0 ? 'Añadir archivos' : count === 1 ? '1 archivo' : `${count} archivos`);

export default function CoursesView() {
  const { state } = useApp();
  const { addTags, updateTag, deleteTag, updateSettings } = useAppActions();
  const [panel, setPanel] = useState<Panel>(null);
  const { selectedCiclo, career, legalTools } = state.settings;
  const courses = state.tags.filter((tag) => !tag.isPersonal);
  const personalTags = state.tags.filter((tag) => tag.isPersonal);
  const cycles = [...new Set([...courses.flatMap((tag) => tag.cycle ?? []), ...(selectedCiclo === null ? [] : [selectedCiclo])])].sort((a, b) => a - b);
  const visible = courses.filter((tag) => selectedCiclo === null || tag.cycle == null || tag.cycle === selectedCiclo);
  const credits = visible.reduce((total, tag) => total + (tag.credits ?? 0), 0);
  const summary = visible.length
    ? `${selectedCiclo === null ? 'En total' : `Ciclo ${selectedCiclo}`}: ${visible.length} ${visible.length === 1 ? 'curso' : 'cursos'}${credits ? ` y ${credits} créditos` : ''}.`
    : 'Arma tu propio plan, sea cual sea tu carrera.';

  const [files, setFiles] = useState<CourseFile[]>([]);
  /** Curso cuyos archivos se ven; '' para los de cursos eliminados. */
  const [openCourse, setOpenCourse] = useState<string | null>(null);
  const loadFiles = useCallback(() => getCourseFiles().then(setFiles).catch((error: unknown) => console.error('No se pudieron leer los archivos.', error)), []);
  useEffect(() => { void loadFiles(); }, [loadFiles]);
  const orphans = files.filter((file) => !state.tags.some((tag) => tag.id === file.courseId));
  const openTag = state.tags.find((tag) => tag.id === openCourse);

  const remove = (tag: Tag) => {
    const linked = [
      [state.evaluations.filter((item) => item.courseId === tag.id).length, 'evaluaciones'],
      [state.studyNotes.filter((item) => item.courseId === tag.id).length, 'apuntes'],
      [state.earnedPoints.filter((item) => item.courseId === tag.id).length, 'registros de puntos'],
      [state.scheduleClasses.filter((item) => item.courseId === tag.id).length, 'clases del horario'],
    ].filter(([count]) => count).map(([count, label]) => `${count} ${label}`);
    if (linked.length && !window.confirm(`¿Eliminar «${tag.name}»?\n\nTambién se borrará lo que tiene dentro: ${linked.join(', ')}.`)) return;
    deleteTag(tag.id);
    if (panel?.kind === 'course' && panel.tag?.id === tag.id) setPanel(null);
  };

  return (
    <div className="animate-fade-in mx-auto w-full max-w-[1120px]">
      <PageHeader scene="cursos"
        title="Mis cursos"
        subtitle={<>{career && <span className="block font-semibold">{career}</span>}{summary}</>}
        action={(
          <>
            <button type="button" onClick={() => setPanel(panel?.kind === 'course' && !panel.tag ? null : { kind: 'course', tag: null })} className="btn-primary inline-flex items-center gap-2 text-sm"><CirclePlus size={16} aria-hidden="true" /> Añadir curso</button>
            <button type="button" onClick={() => setPanel(panel?.kind === 'list' ? null : { kind: 'list' })} className="btn-secondary inline-flex items-center gap-2 text-sm"><ListPlus size={16} aria-hidden="true" /> Añadir varios</button>
          </>
        )}
      />

      <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Ciclo o semestre">
        <button type="button" className="choice" aria-pressed={selectedCiclo === null} onClick={() => updateSettings({ selectedCiclo: null })}>Todos</button>
        {cycles.map((cycle) => <button key={cycle} type="button" className="choice" aria-pressed={selectedCiclo === cycle} onClick={() => updateSettings({ selectedCiclo: cycle })}>Ciclo {cycle}</button>)}
        {(cycles.at(-1) ?? 0) < MAX_CYCLE && <button type="button" className="choice inline-flex items-center gap-1.5" onClick={() => updateSettings({ selectedCiclo: (cycles.at(-1) ?? 0) + 1 })}><Plus size={14} aria-hidden="true" /> Nuevo ciclo</button>}
      </div>

      {panel?.kind === 'course' && (
        <CourseForm
          key={panel.tag?.id ?? 'new'}
          tag={panel.tag}
          cycle={selectedCiclo}
          defaultColor={COURSE_COLOR_PALETTE[visible.length % COURSE_COLOR_PALETTE.length].value}
          onCancel={() => setPanel(null)}
          onSave={(course) => {
            if (panel.tag) updateTag({ ...panel.tag, ...course });
            else addTags([course]);
            setPanel(null);
          }}
        />
      )}
      {panel?.kind === 'list' && (
        <CourseList cycle={selectedCiclo} count={visible.length} offerLaw={legalTools} onCancel={() => setPanel(null)} onSave={(items, cycle) => {
          addTags(items);
          if (cycle !== null) updateSettings({ selectedCiclo: cycle });
          setPanel(null);
        }} />
      )}

      {openCourse !== null && (
        <CourseFiles title={openTag?.name ?? 'Archivos sin curso'} courseId={openTag?.id ?? null} files={openTag ? files.filter((file) => file.courseId === openTag.id) : orphans} onChange={loadFiles} onClose={() => setOpenCourse(null)} />
      )}
      {orphans.length > 0 && <button type="button" className="btn-secondary mb-5 inline-flex items-center gap-2 text-sm" onClick={() => setOpenCourse('')}><Paperclip size={15} aria-hidden="true" /> Archivos sin curso ({orphans.length})</button>}

      {personalTags.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-3 text-lg text-ink">Etiquetas personales</h2>
          <div className="flex flex-wrap gap-2">
            {personalTags.map((tag) => (
              <span key={tag.id} className="tag gap-1 !py-0.5 text-sm" style={getCourseColorStyle(tag.color, tag.id)}>
                {tag.name}
                <button type="button" className="grid h-8 w-7 place-items-center" aria-label={`Editar ${tag.name}`} onClick={() => setPanel({ kind: 'course', tag })}><Pencil size={13} aria-hidden="true" /></button>
                <button type="button" className="grid h-8 w-7 place-items-center" aria-label={`Eliminar ${tag.name}`} onClick={() => remove(tag)}><Trash2 size={13} aria-hidden="true" /></button>
              </span>
            ))}
          </div>
        </section>
      )}

      {visible.length ? (
        <div className="course-shelf">
          {visible.map((tag) => (
            <article key={tag.id} className="course-book" style={getCourseColorStyle(tag.color, tag.id)}>
              <div className="-mr-2 -mt-1 flex min-h-9 items-center justify-between gap-1">
                <span className="truncate text-sm">{tag.code}</span>
                <EditDelete name={tag.name} onEdit={() => { setPanel({ kind: 'course', tag }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} onDelete={() => remove(tag)} />
              </div>
              <h3>{tag.name}</h3>
              <div className="mt-auto pt-4 text-sm">
                <button type="button" className="mb-1 inline-flex min-h-9 items-center gap-1.5 font-medium underline-offset-4 hover:underline" aria-label={`Archivos de ${tag.name}`} onClick={() => setOpenCourse(tag.id)}><Paperclip size={15} aria-hidden="true" /> {countFiles(files.filter((file) => file.courseId === tag.id).length)}</button>
                {tag.credits != null && <p>{tag.credits} {tag.credits === 1 ? 'crédito' : 'créditos'}</p>}
                {selectedCiclo === null && tag.cycle != null && <p>Ciclo {tag.cycle}</p>}
                {tag.requirement && <p>Requiere {tag.requirement}</p>}
              </div>
            </article>
          ))}
        </div>
      ) : !panel && (
        <EmptyScene title={selectedCiclo === null ? 'Tu estante está vacío' : `El ciclo ${selectedCiclo} está vacío`} action={(
          <>
            <button type="button" className="btn-night is-lit" onClick={() => setPanel({ kind: 'list' })}><ListPlus size={16} aria-hidden="true" /> Añadir varios a la vez</button>
            <button type="button" className="btn-night" onClick={() => setPanel({ kind: 'course', tag: null })}>Añadir uno</button>
          </>
        )}>
          Con tus cursos podrás armar el horario, llevar tus notas y ordenar tus apuntes.
        </EmptyScene>
      )}
    </div>
  );
}

function CycleSelect({ value, onChange }: { value: number | null; onChange: (value: number | null) => void }) {
  return (
    <label className="field-label !mb-0">Ciclo o semestre
      <select className="input-field mt-2 !font-normal" value={value ?? ''} onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}>
        <option value="">Sin ciclo</option>
        {Array.from({ length: MAX_CYCLE }, (_, index) => <option key={index} value={index + 1}>Ciclo {index + 1}</option>)}
      </select>
    </label>
  );
}

function CourseForm({ tag, cycle, defaultColor, onSave, onCancel }: { tag: Tag | null; cycle: number | null; defaultColor: string; onSave: (course: Omit<Tag, 'id'>) => void; onCancel: () => void }) {
  const [form, setForm] = useState({
    name: tag?.name ?? '', code: tag?.code ?? '', credits: tag?.credits?.toString() ?? '', requirement: tag?.requirement ?? '',
    cycle: tag ? tag.cycle ?? null : cycle, color: tag?.color ?? defaultColor,
  });
  const isPersonal = tag?.isPersonal ?? false;
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    onSave({
      name: form.name.trim(), color: form.color, isPersonal, code: form.code.trim(), requirement: form.requirement.trim(),
      cycle: form.cycle, credits: form.credits === '' ? null : Number(form.credits),
    });
  };
  return (
    <form onSubmit={save} className="card mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <h2 className="text-xl text-ink sm:col-span-2 lg:col-span-4">{tag ? `Editar ${isPersonal ? 'etiqueta' : 'curso'}` : 'Nuevo curso'}</h2>
      <label className="field-label !mb-0 sm:col-span-2">Nombre<GrowingField autoFocus required maxLength={120} className="input-field mt-2 !font-normal" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
      {!isPersonal && (
        <>
          <CycleSelect value={form.cycle} onChange={(value) => setForm({ ...form, cycle: value })} />
          <label className="field-label !mb-0">Créditos (opcional)<input type="number" min="0" max="60" step="0.5" className="input-field mt-2 !font-normal" value={form.credits} onChange={(event) => setForm({ ...form, credits: event.target.value })} /></label>
          <label className="field-label !mb-0 sm:col-span-1 lg:col-span-2">Código (opcional)<input maxLength={30} className="input-field mt-2 !font-normal" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} /></label>
          <label className="field-label !mb-0 sm:col-span-1 lg:col-span-2">Requisito (opcional)<GrowingField maxLength={120} className="input-field mt-2 !font-normal" value={form.requirement} onChange={(event) => setForm({ ...form, requirement: event.target.value })} /></label>
        </>
      )}
      <fieldset className="sm:col-span-2 lg:col-span-4">
        <legend className="field-label">Color</legend>
        <div className="flex flex-wrap gap-3">
          {COURSE_COLOR_PALETTE.map((color) => (
            <button type="button" key={color.value} onClick={() => setForm({ ...form, color: color.value })} aria-label={color.name} aria-pressed={form.color === color.value} className={`h-9 w-9 rounded-full border border-token ${form.color === color.value ? 'ring-2 ring-primary ring-offset-2' : ''}`} style={{ backgroundColor: color.value }} />
          ))}
        </div>
      </fieldset>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
        <button type="submit" className="btn-primary text-sm">{tag ? 'Guardar cambios' : 'Guardar curso'}</button>
        <button type="button" className="btn-secondary text-sm" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

function CourseList({ cycle: initialCycle, count, offerLaw, onSave, onCancel }: { cycle: number | null; count: number; offerLaw: boolean; onSave: (courses: Omit<Tag, 'id'>[], cycle: number | null) => void; onCancel: () => void }) {
  const [text, setText] = useState('');
  const [cycle, setCycle] = useState(initialCycle);
  const plan = cycle === null ? [] : getLawCourses(cycle);
  const courses = parseCourseList(text, cycle, count).map((course) => {
    const official = offerLaw ? plan.find((item) => item.name === course.name) : undefined;
    return official ? { ...course, code: official.code, requirement: official.requirement } : course;
  });
  return (
    <form className="card mb-6 grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]" onSubmit={(event) => { event.preventDefault(); if (courses.length) onSave(courses, cycle); }}>
      <h2 className="text-xl text-ink sm:col-span-2">Añadir varios cursos</h2>
      <label className="field-label !mb-0">Un curso por línea
        <textarea autoFocus className="input-field mt-2 min-h-44 !font-normal" value={text} onChange={(event) => setText(event.target.value)} placeholder={'Anatomía humana, 5\nQuímica general, 4\nRedacción'} />
      </label>
      <div className="space-y-4">
        <CycleSelect value={cycle} onChange={setCycle} />
        <p className="text-sm leading-relaxed text-muted">Si quieres, escribe una coma y los créditos al final de la línea.</p>
        {offerLaw && cycle !== null && LAW_CYCLES.includes(cycle) && (
          <button type="button" className="btn-secondary w-full text-sm" onClick={() => setText(plan.map((course) => `${course.name}, ${course.credits}`).join('\n'))}>Usar plan de Derecho, ciclo {cycle}</button>
        )}
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="btn-primary text-sm" disabled={!courses.length}>{courses.length > 1 ? `Guardar ${courses.length} cursos` : 'Guardar'}</button>
        <button type="button" className="btn-secondary text-sm" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
