import type { ThemeId } from './data/temas';
import type { HomeLayout } from './utils/homeLayout';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  dueDate: string | null;
  priority: 'baja' | 'media' | 'alta';
  tagId: string;
  createdAt: string;
  /** Evaluación a la que pertenece, si la tarea es parte de un plan de repaso. */
  evaluationId?: string;
  /** Cada cuánto vuelve a aparecer al completarla. */
  repeat?: 'diaria' | 'semanal' | 'quincenal' | 'mensual';
  /** Tarea completada de la que salió esta repetición. */
  previousId?: string;
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  completedDates: string[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  endTime?: string;
  tagId: string;
  type: 'clase' | 'examen' | 'salida' | 'otro';
}

export type ScheduleClassType = 'teoria' | 'practica' | 'laboratorio';

export interface ScheduleClass {
  id: string;
  courseId: string;
  day: number;
  startTime: string;
  endTime: string;
  classroom: string;
  type: ScheduleClassType;
}

export interface ScheduleRange {
  startTime: string;
  endTime: string;
}

export type EvaluationType = 'practica' | 'parcial' | 'final' | 'trabajo' | 'otro';

export interface Evaluation {
  id: string;
  courseId: string;
  name: string;
  type: EvaluationType;
  week: number;
  weight: number;
  grade: number | null;
  date: string | null;
}

export interface StudyNote {
  id: string;
  kind: 'quick' | 'course';
  title: string;
  content: string;
  courseId: string | null;
  date: string;
  week: number | null;
  createdAt: string;
}

export interface EarnedPoint {
  id: string;
  courseId: string;
  title: string;
  date: string;
  earned: number;
  outOf: number;
  detail: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  courseId: string | null;
  /** Caja del repaso espaciado: 0 es nueva u olvidada. */
  box: number;
  due: string;
}

export interface CaseBrief {
  id: string;
  title: string;
  reference: string;
  courseId: string | null;
  facts: string;
  issue: string;
  ruling: string;
  opinion: string;
  updatedAt: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  isPersonal: boolean;
  /** Solo en cursos. Sin ciclo, el curso se ve en todos. */
  cycle?: number | null;
  code?: string;
  credits?: number | null;
  requirement?: string;
}

export interface Settings {
  /** Cómo quiere que la salude la app. Vacío: saludo sin nombre. */
  name: string;
  career: string;
  /** Locuciones, fichas de casos y cálculo de plazos hábiles. */
  legalTools: boolean;
  darkMode: boolean;
  theme: ThemeId;
  /** Usa el tema de temporada cuando hay uno. */
  autoSeason: boolean;
  /** Un tema distinto cada día, cuando no hay uno de temporada. */
  dailyTheme: boolean;
  reminders: boolean;
  /** Nieve, pétalos y demás por toda la pantalla. */
  effects: boolean;
  homeLayout: HomeLayout;
  /** Ocultó la guía de primeros pasos. */
  guideHidden: boolean;
  selectedCiclo: number | null;
  gradingScaleMax: number;
  passingGrade: number;
}

export interface AppState {
  tasks: Task[];
  habits: Habit[];
  events: CalendarEvent[];
  scheduleClasses: ScheduleClass[];
  scheduleRange: ScheduleRange;
  evaluations: Evaluation[];
  studyNotes: StudyNote[];
  earnedPoints: EarnedPoint[];
  flashcards: Flashcard[];
  cases: CaseBrief[];
  songs: Song[];
  extraHolidays: string[];
  tags: Tag[];
  dayNotes: Record<string, string>;
  settings: Settings;
  onboardingDone: boolean;
  frases: string[];
}

export type NavTab = 'inicio' | 'semana' | 'calendario' | 'tareas' | 'enfoque' | 'habitos' | 'eventos' | 'cursos' | 'estudio' | 'notas' | 'canciones' | 'ajustes';

export interface Song {
  id: number;
  titulo: string;
  artista: string;
  momento: string;
  nota_personal: string;
  /** Enlace, «archivo:<id>» para un audio guardado en el dispositivo o «sonido:<tipo>». */
  url: string;
  favorita: boolean;
  /** Imagen y página del artista, en las canciones del catálogo. */
  portada?: string;
  pagina?: string;
}
