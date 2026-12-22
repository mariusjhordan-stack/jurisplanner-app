import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { formatDateLong, getToday } from '../utils/dates';
import { getCourseGradeSummary, type GradeCourse } from '../utils/gradebook';

const round = (value: number) => String(Math.round(value * 100) / 100);

/** Hoja de notas. Solo aparece al imprimir o guardar como PDF. */
export default function GradeReport({ courses, average }: { courses: GradeCourse[]; average: number | null }) {
  const { state } = useApp();
  const { name, career, selectedCiclo, gradingScaleMax: max, passingGrade } = state.settings;
  return createPortal(
    <div className="print-sheet">
      <header>
        <div>
          <h1>{name ? `Notas de ${name}` : 'Mis notas'}</h1>
          <p>{[career, selectedCiclo === null ? '' : `Ciclo ${selectedCiclo}`, formatDateLong(getToday())].filter(Boolean).join(', ')}</p>
        </div>
        {average !== null && <p className="print-average"><strong>{round(average)}</strong> de {max}<br />Promedio</p>}
      </header>
      {courses.map((course) => {
        const evaluations = state.evaluations.filter((item) => item.courseId === course.id).sort((a, b) => a.week - b.week);
        const summary = getCourseGradeSummary(evaluations, max, passingGrade);
        return (
          <section key={course.id}>
            <h2>{course.name}</h2>
            {evaluations.length ? (
              <table>
                <thead><tr><th>Evaluación</th><th>Semana</th><th>Peso</th><th>Nota</th></tr></thead>
                <tbody>{evaluations.map((item) => <tr key={item.id}><td>{item.name}</td><td>{item.week}</td><td>{item.weight} %</td><td>{item.grade ?? 'Pendiente'}</td></tr>)}</tbody>
              </table>
            ) : <p>Sin evaluaciones.</p>}
            {summary.average !== null && <p className="print-total">Promedio: <strong>{round(summary.average)}</strong>, con el {round(summary.evaluatedWeight)} % evaluado</p>}
          </section>
        );
      })}
      <footer>Hecho con los datos registrados en JurisPlanner. No es un documento oficial.</footer>
    </div>,
    document.body,
  );
}
