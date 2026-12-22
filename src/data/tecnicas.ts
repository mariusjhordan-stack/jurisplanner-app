/** Una técnica de estudio por día, útil en cualquier carrera. */
const TECNICAS = [
  ['Explícalo fácil', 'Cuenta el tema en voz alta como si la otra persona no supiera nada. Donde te trabas, ahí toca repasar.'],
  ['Cierra el libro', 'Lee una página, ciérrala y escribe lo que recuerdas. Recordar enseña más que releer.'],
  ['Poco y varias veces', 'Media hora en cuatro días distintos rinde más que dos horas seguidas la noche anterior.'],
  ['Mezcla los temas', 'Alterna ejercicios de temas distintos. Cuesta más, y por eso se queda.'],
  ['Pregunta por qué', 'Ante cada dato, pregúntate por qué es así. Unirlo con algo que ya sabes lo fija.'],
  ['Primero lo difícil', 'Empieza por lo que más evitas, mientras tienes la cabeza fresca.'],
  ['Hazte un examen', 'Resuelve una prueba pasada con reloj y sin apuntes. Luego corrige con calma.'],
  ['Dibuja el tema', 'Un esquema, una línea de tiempo o un mapa: palabra e imagen juntas se recuerdan mejor.'],
  ['Una sola cosa', 'Deja el celular en otra habitación durante un bloque de 25 minutos.'],
  ['Duerme antes', 'El sueño ordena lo que estudiaste. Una noche completa vale más que tres horas de madrugada.'],
  ['Apunta con tus palabras', 'Copiar textual no obliga a pensar. Resume cada idea en una frase tuya.'],
] as const;

export function getTecnica(date: string) {
  const [title, detail] = TECNICAS[Math.floor(Date.parse(date) / 86_400_000) % TECNICAS.length];
  return { title, detail };
}
