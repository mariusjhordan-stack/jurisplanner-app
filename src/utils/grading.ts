/** Escalas habituales, para no tener que escribirlas. */
export const GRADING_PRESETS = [
  { max: 20, passing: 11 },
  { max: 10, passing: 6 },
  { max: 100, passing: 60 },
  { max: 5, passing: 3 },
] as const;
