export const HOME_BLOCKS = [
  { id: 'clase', label: 'Próxima clase', wide: true },
  { id: 'plazos', label: 'Próximos plazos', wide: false },
  { id: 'racha', label: 'Racha actual', wide: false },
  { id: 'consejo', label: 'Consejo del día', wide: false },
  { id: 'habitos', label: 'Hábitos de hoy', wide: false },
  { id: 'frase', label: 'Tu frase', wide: false },
  { id: 'semana', label: 'Tu progreso', wide: true },
  { id: 'musica', label: 'Música', wide: true },
] as const;

export type HomeBlock = (typeof HOME_BLOCKS)[number]['id'];
export interface HomeLayout { order: HomeBlock[]; hidden: HomeBlock[] }

const IDS = HOME_BLOCKS.map((block) => block.id);

/** Descarta bloques desconocidos y añade al final los que falten. */
export function normalizeHomeLayout(value: unknown): HomeLayout {
  const read = (key: 'order' | 'hidden'): HomeBlock[] => {
    const list = typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[key] : undefined;
    return Array.isArray(list) ? IDS.filter((id) => list.includes(id)).sort((a, b) => list.indexOf(a) - list.indexOf(b)) : [];
  };
  const order = read('order');
  return { order: [...order, ...IDS.filter((id) => !order.includes(id))], hidden: read('hidden') };
}
