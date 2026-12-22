import type { Evaluation, Tag } from '../types';

export interface GradeCourse {
  id: string;
  name: string;
  color: string;
  credits: number | null;
}

export interface CourseGradeSummary {
  accumulated: number;
  evaluatedWeight: number;
  remainingWeight: number;
  totalWeight: number;
  average: number | null;
  neededGrade: number | null;
  alreadyPassed: boolean;
  unreachable: boolean;
}

/** Cursos del ciclo elegido, más los que no pertenecen a ninguno. Sin ciclo elegido, todos. */
export function getGradeCourses(tags: Tag[], selectedCiclo: number | null): GradeCourse[] {
  return tags
    .filter((tag) => !tag.isPersonal && (selectedCiclo === null || tag.cycle == null || tag.cycle === selectedCiclo))
    .map((tag) => ({ id: tag.id, name: tag.name, color: tag.color, credits: tag.credits ?? null }));
}

export function getCourseGradeSummary(
  evaluations: Evaluation[],
  gradingScaleMax: number,
  passingGrade: number,
): CourseGradeSummary {
  const graded = evaluations.filter((evaluation) => evaluation.grade !== null);
  const evaluatedWeight = graded.reduce((sum, evaluation) => sum + evaluation.weight, 0);
  const totalWeight = evaluations.reduce((sum, evaluation) => sum + evaluation.weight, 0);
  const remainingWeight = Math.max(0, 100 - evaluatedWeight);
  const accumulated = graded.reduce(
    (sum, evaluation) => sum + (evaluation.grade ?? 0) * evaluation.weight / 100,
    0,
  );
  const average = evaluatedWeight > 0 ? accumulated * 100 / evaluatedWeight : null;
  const alreadyPassed = accumulated >= passingGrade;
  const neededGrade = remainingWeight > 0
    ? (passingGrade - accumulated) / (remainingWeight / 100)
    : null;

  return {
    accumulated,
    evaluatedWeight,
    remainingWeight,
    totalWeight,
    average,
    neededGrade,
    alreadyPassed,
    unreachable: totalWeight > 0 && !alreadyPassed && (
      remainingWeight <= 0 || (neededGrade !== null && neededGrade > gradingScaleMax)
    ),
  };
}

export function hasCredits(courses: GradeCourse[]): boolean {
  return courses.some((course) => (course.credits ?? 0) > 0);
}

export function getCycleAverage(
  courses: GradeCourse[],
  evaluations: Evaluation[],
  gradingScaleMax: number,
  passingGrade: number,
): number | null {
  let weightedTotal = 0;
  let creditTotal = 0;

  // Si ningún curso tiene créditos, todos pesan igual.
  const byCredits = hasCredits(courses);
  courses.forEach((course) => {
    const courseEvaluations = evaluations.filter((evaluation) => evaluation.courseId === course.id);
    const summary = getCourseGradeSummary(courseEvaluations, gradingScaleMax, passingGrade);
    const weight = byCredits ? course.credits ?? 0 : 1;
    if (summary.average === null) return;
    weightedTotal += summary.average * weight;
    creditTotal += weight;
  });

  return creditTotal > 0 ? weightedTotal / creditTotal : null;
}

export function formatGrade(value: number): string {
  return new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}
