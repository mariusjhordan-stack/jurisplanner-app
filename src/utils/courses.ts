import planEstudios from '../data/plan-estudios.json';
import type { Tag } from '../types';
import { COURSE_COLOR_PALETTE } from './courseColors';

export const LAW_CAREER = 'Derecho y Ciencias Políticas';
export const LAW_CYCLES = planEstudios.ciclos.map((item) => item.ciclo);

type NewCourse = Omit<Tag, 'id'>;

function details(course: (typeof planEstudios.ciclos)[number]['cursos'][number]) {
  return {
    code: course.codigo,
    credits: Number(course.creditos),
    requirement: course.requisito === 'Ninguno' ? '' : course.requisito,
  };
}

function colorAt(index: number): string {
  return COURSE_COLOR_PALETTE[index % COURSE_COLOR_PALETTE.length].value;
}

/** Cursos de un ciclo del plan de Derecho, listos para editar. */
export function getLawCourses(cycle: number): NewCourse[] {
  const courses = planEstudios.ciclos.find((item) => item.ciclo === cycle)?.cursos ?? [];
  return courses.map((course, index) => ({
    name: course.nombre, color: colorAt(index), isPersonal: false, cycle, ...details(course),
  }));
}

/** Completa los cursos que la versión anterior guardaba solo con nombre y color. */
export function upgradeCourse(tag: Tag): Tag {
  const match = /^course-(\d+)-(\d+)$/.exec(tag.id);
  if (!match || tag.cycle !== undefined) return tag;
  const cycle = Number(match[1]);
  const course = planEstudios.ciclos.find((item) => item.ciclo === cycle)?.cursos[Number(match[2])];
  return { ...tag, cycle, ...(course ? details(course) : {}) };
}

/** Un curso por línea. Un número al final, tras coma, punto y coma o tabulación, son los créditos. */
export function parseCourseList(text: string, cycle: number | null, startIndex = 0): NewCourse[] {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, 60).map((line, index) => {
    const match = /^(.*\S)\s*[,;\t]\s*(\d+(?:[.]\d+)?)$/.exec(line);
    return {
      name: (match ? match[1] : line).slice(0, 120),
      color: colorAt(startIndex + index),
      isPersonal: false,
      cycle,
      credits: match ? Number(match[2]) : null,
    };
  });
}
