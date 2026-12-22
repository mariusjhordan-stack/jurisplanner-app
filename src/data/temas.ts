export const THEMES = [
  { id: 'lavanda', name: 'Lavanda', description: 'Crema, lila y luz de luna', group: 'siempre' },
  { id: 'biblioteca', name: 'Biblioteca', description: 'Verde botella y latón, como una sala de lectura', group: 'siempre' },
  { id: 'toga', name: 'Toga', description: 'Negro, blanco y borgoña', group: 'siempre' },
  { id: 'rosa', name: 'Rosa', description: 'Rosa intenso con toques de durazno', group: 'siempre' },
  { id: 'costa', name: 'Costa', description: 'Azul de mar y atardecer coral', group: 'siempre' },
  { id: 'navidad', name: 'Navidad', description: 'Pino, rojo y nieve', group: 'temporada', season: 'Del 1 al 30 de diciembre' },
  { id: 'anionuevo', name: 'Año nuevo', description: 'Medianoche, dorado y fuegos artificiales', group: 'temporada', season: 'Del 31 de diciembre al 6 de enero' },
  { id: 'patrias', name: 'Fiestas Patrias', description: 'Rojo y blanco con banderolas', group: 'temporada', season: 'Todo julio' },
  { id: 'primavera', name: 'Primavera', description: 'Brotes verdes y pétalos', group: 'temporada', season: 'Del 23 de septiembre al 15 de octubre' },
  { id: 'criolla', name: 'Noche criolla', description: 'Ciruela y faroles naranjas', group: 'temporada', season: 'Del 24 al 31 de octubre' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

/** Tema de temporada para una fecha AAAA-MM-DD, o null si no hay ninguna. */
export function getSeasonTheme(date: string): ThemeId | null {
  const day = date.slice(5);
  if (day >= '12-31' || day <= '01-06') return 'anionuevo';
  if (day >= '12-01') return 'navidad';
  if (day >= '07-01' && day <= '07-31') return 'patrias';
  if (day >= '09-23' && day <= '10-15') return 'primavera';
  if (day >= '10-24' && day <= '10-31') return 'criolla';
  return null;
}

/** Recorre los temas de todo el año, uno por día. */
export function getDailyTheme(date: string): ThemeId {
  const everyday = THEMES.filter((theme) => theme.group === 'siempre');
  return everyday[Math.floor(Date.parse(date) / 86_400_000) % everyday.length].id;
}
