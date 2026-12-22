export const LOCUCIONES = [
  { latin: 'Pacta sunt servanda', meaning: 'Los pactos deben cumplirse.' },
  { latin: 'Audi alteram partem', meaning: 'Escucha también a la otra parte.' },
  { latin: 'In dubio pro reo', meaning: 'En caso de duda, a favor del acusado.' },
  { latin: 'Suum cuique tribuere', meaning: 'Dar a cada uno lo suyo.' },
  { latin: 'Iura novit curia', meaning: 'El juez conoce el derecho.' },
  { latin: 'Non bis in idem', meaning: 'Nadie puede ser juzgado dos veces por lo mismo.' },
  { latin: 'Ubi societas, ibi ius', meaning: 'Donde hay sociedad, hay derecho.' },
  { latin: 'Nullum crimen, nulla poena sine lege', meaning: 'No hay delito ni pena sin una ley previa.' },
  { latin: 'Nemo iudex in causa sua', meaning: 'Nadie puede ser juez de su propia causa.' },
  { latin: 'Prior tempore, potior iure', meaning: 'Primero en el tiempo, mejor en el derecho.' },
  { latin: 'Ignorantia iuris non excusat', meaning: 'Desconocer la ley no exime de cumplirla.' },
  { latin: 'Lex posterior derogat priori', meaning: 'La ley posterior deroga a la anterior.' },
  { latin: 'Dura lex, sed lex', meaning: 'La ley es dura, pero es la ley.' },
] as const;

export function getLocucion(date: string) {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  return LOCUCIONES[day % LOCUCIONES.length];
}
