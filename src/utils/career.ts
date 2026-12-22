export const CAREERS = [
  'Administración', 'Arquitectura', 'Biología', 'Ciencias de la Comunicación', 'Contabilidad', 'Derecho y Ciencias Políticas', 'Diseño Gráfico', 'Economía', 'Educación',
  'Enfermería', 'Farmacia y Bioquímica', 'Ingeniería Civil', 'Ingeniería de Sistemas', 'Ingeniería Industrial', 'Medicina Humana', 'Medicina Veterinaria', 'Odontología', 'Psicología', 'Turismo y Hotelería',
];

export type Emblem = 'balanza' | 'salud' | 'engranaje' | 'barras' | 'pincel' | 'atomo' | 'libro';

const RULES: [RegExp, Emblem][] = [
  [/derecho|leyes|juridic|politic/, 'balanza'],
  [/medicin|enfermer|odontolog|salud|farmacia|obstetr|nutric|veterinar|psicolog|terap/, 'salud'],
  [/ingenier|sistemas|software|mecanic|electron|informatic|computac|industrial/, 'engranaje'],
  [/administra|contab|econom|negocio|finanz|marketing|estadistic|matematic/, 'barras'],
  [/arte|diseno|arquitect|musica|danza|cine|teatro|moda/, 'pincel'],
  [/biolog|quimic|fisica|ambient|geolog|agronom|forestal/, 'atomo'],
];

/** Símbolo del edificio de la portada según la carrera. */
export function getEmblem(career: string): Emblem {
  const text = career.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return RULES.find(([pattern]) => pattern.test(text))?.[1] ?? 'libro';
}

export const isLawCareer = (career: string) => getEmblem(career) === 'balanza';
