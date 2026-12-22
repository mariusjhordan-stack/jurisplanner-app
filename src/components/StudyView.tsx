import { useMemo } from 'react';
import { Calculator, CalendarCheck, Layers, Scale } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTodayInLima } from '../utils/dates';
import { getDeadlines } from '../utils/deadlines';
import { getGradeCourses } from '../utils/gradebook';
import CasesPanel from './CasesPanel';
import ExamsPanel from './ExamsPanel';
import FlashcardsPanel from './FlashcardsPanel';
import LegalCalculator from './LegalCalculator';
import PageHeader from './PageHeader';

const SECTIONS = [
  { id: 'exams', label: 'Exámenes', icon: CalendarCheck, legal: false },
  { id: 'cards', label: 'Tarjetas', icon: Layers, legal: false },
  { id: 'cases', label: 'Casos', icon: Scale, legal: true },
  { id: 'deadlines', label: 'Calcular plazos', icon: Calculator, legal: true },
] as const;

export type StudySection = (typeof SECTIONS)[number]['id'];

interface StudyViewProps {
  section: StudySection;
  onSectionChange: (section: StudySection) => void;
  onOpenNotes: () => void;
}

export default function StudyView({ section, onSectionChange, onOpenNotes }: StudyViewProps) {
  const { state } = useApp();
  const { legalTools } = state.settings;
  const today = getTodayInLima();
  const sections = SECTIONS.filter((item) => legalTools || !item.legal);
  const active = sections.some((item) => item.id === section) ? section : 'exams';
  const courses = useMemo(() => getGradeCourses(state.tags, state.settings.selectedCiclo), [state.settings.selectedCiclo, state.tags]);

  const exams = getDeadlines(state, today).filter((item) => item.kind === 'evaluation').length;
  const due = state.flashcards.filter((card) => card.due <= today).length;
  const details: Record<StudySection, string> = {
    exams: exams ? `${exams} por rendir` : 'Sin fechas',
    cards: due ? `${due} para hoy` : state.flashcards.length ? 'Al día' : 'Empieza un mazo',
    cases: state.cases.length === 1 ? '1 ficha' : `${state.cases.length} fichas`,
    deadlines: 'Días hábiles',
  };

  return (
    <div className="animate-fade-in mx-auto w-full max-w-[1040px]">
      <PageHeader scene={legalTools ? 'estudio' : 'lectura'} title="Estudio" subtitle={legalTools ? 'Prepara exámenes, repasa conceptos y ordena tus casos.' : 'Prepara tus exámenes y repasa con tarjetas.'} />
      <div className="study-tabs" role="group" aria-label="Secciones de estudio">
        {sections.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={active === id} onClick={() => onSectionChange(id)}>
            <Icon size={22} aria-hidden="true" />
            <span className="min-w-0"><span className="block font-serif text-lg leading-tight">{label}</span><span className="block text-sm">{details[id]}</span></span>
          </button>
        ))}
      </div>
      {active === 'exams' && <ExamsPanel today={today} onOpenNotes={onOpenNotes} />}
      {active === 'cards' && <FlashcardsPanel today={today} courses={courses} />}
      {active === 'cases' && <CasesPanel courses={courses} />}
      {active === 'deadlines' && <LegalCalculator today={today} />}
    </div>
  );
}
