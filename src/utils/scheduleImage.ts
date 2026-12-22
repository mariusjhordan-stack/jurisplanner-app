import type { ScheduleClass, Tag } from '../types';
import { getCourseColorStyle } from './courseColors';
import { timeToMinutes, WEEKDAYS } from './schedule';

const WIDTH = 1600;
const HEADER = 190;
const HOURS = 100;
const ROW = 84;

/** Parte el texto en renglones que caben; el último se corta con puntos suspensivos. */
function wrap(context: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (!line || context.measureText(next).width <= width) line = next;
    else { lines.push(line); line = word; }
  }
  lines.push(line);
  const visible = lines.slice(0, maxLines);
  return visible.map((item, index) => {
    const cut = index === maxLines - 1 && lines.length > maxLines;
    let value = item;
    while (value && context.measureText(cut || value !== item ? `${value}…` : value).width > width) value = value.slice(0, -1);
    return cut || value !== item ? `${value.trimEnd()}…` : value;
  });
}

/** Dibuja el horario con los colores del tema en pantalla. */
export async function createScheduleImage(classes: ScheduleClass[], courses: Map<string, Tag>, title: string): Promise<Blob> {
  const style = getComputedStyle(document.documentElement);
  const color = (name: string) => style.getPropertyValue(name).trim();
  const serif = getComputedStyle(document.querySelector('h1, h2') ?? document.body).fontFamily;
  const sans = getComputedStyle(document.body).fontFamily;
  // El lienzo no espera a las letras: hay que pedirlas antes.
  await Promise.all([`600 52px ${serif}`, `600 21px ${sans}`, `500 18px ${sans}`].map((font) => document.fonts.load(font, title)));

  const lastDay = Math.max(5, ...classes.map((item) => item.day));
  const days = WEEKDAYS.slice(0, lastDay);
  const first = Math.floor(Math.min(...classes.map((item) => timeToMinutes(item.startTime))) / 60);
  const last = Math.ceil(Math.max(...classes.map((item) => timeToMinutes(item.endTime))) / 60);
  const column = (WIDTH - HOURS - 40) / days.length;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEADER + (last - first) * ROW + 50;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No se pudo dibujar el horario.');

  context.fillStyle = color('--bg');
  context.fillRect(0, 0, WIDTH, canvas.height);
  context.fillStyle = color('--night');
  context.fillRect(0, 0, WIDTH, 120);
  context.fillStyle = color('--on-night');
  context.font = `600 52px ${serif}`;
  context.fillText(wrap(context, title, WIDTH - 260, 1)[0], 40, 78);
  context.fillStyle = color('--lit');
  context.beginPath();
  context.arc(WIDTH - 80, 60, 32, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = color('--ink');
  context.font = `600 26px ${sans}`;
  context.textAlign = 'center';
  days.forEach((day, index) => context.fillText(day.full, HOURS + column * (index + 0.5), 164));
  context.textAlign = 'left';
  for (let hour = first; hour <= last; hour += 1) {
    const y = HEADER + (hour - first) * ROW;
    context.strokeStyle = color('--border');
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(HOURS, y);
    context.lineTo(WIDTH - 40, y);
    context.stroke();
    context.fillStyle = color('--muted');
    context.font = `500 21px ${sans}`;
    context.fillText(`${String(hour).padStart(2, '0')}:00`, 26, y + 7);
  }

  const overlaps = (a: ScheduleClass, b: ScheduleClass) => a.day === b.day && a.startTime < b.endTime && b.startTime < a.endTime;
  for (const item of classes) {
    const course = courses.get(item.courseId);
    const { backgroundColor, color: ink } = getCourseColorStyle(course?.color ?? '', item.courseId);
    // Las clases que se cruzan comparten el ancho del día.
    const group = classes.filter((other) => overlaps(item, other)).sort((a, b) => a.startTime.localeCompare(b.startTime) || a.id.localeCompare(b.id));
    const width = (column - 10) / group.length;
    const x = HOURS + column * (item.day - 1) + 5 + width * group.indexOf(item);
    const y = HEADER + ((timeToMinutes(item.startTime) - first * 60) / 60) * ROW + 2;
    const height = ((timeToMinutes(item.endTime) - timeToMinutes(item.startTime)) / 60) * ROW - 4;
    context.save();
    context.beginPath();
    context.roundRect(x, y, width - 3, height, 14);
    context.fillStyle = backgroundColor;
    context.fill();
    context.clip();
    context.fillStyle = ink;
    context.font = `600 21px ${sans}`;
    const lines = wrap(context, course?.name ?? 'Clase', width - 26, Math.max(1, Math.floor((height - 34) / 25)));
    lines.forEach((line, index) => context.fillText(line, x + 12, y + 28 + index * 25));
    context.font = `500 18px ${sans}`;
    // Si no entra todo, se quita primero el aula y después la hora de salida.
    const time = `${item.startTime}–${item.endTime}`;
    const detail = [item.classroom ? `${time}, ${item.classroom}` : time, time].find((text) => context.measureText(text).width <= width - 26) ?? item.startTime;
    context.fillText(detail, x + 12, y + 28 + lines.length * 25);
    context.restore();
  }

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo crear la imagen.'))), 'image/png'));
}

/** En el celular abre el menú de compartir; en computadora descarga el archivo. */
export async function deliverImage(blob: Blob, name: string): Promise<void> {
  const file = new File([blob], name, { type: 'image/png' });
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
