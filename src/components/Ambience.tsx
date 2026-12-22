import { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import type { ThemeId } from '../data/temas';

type Shape = 'flake' | 'petal' | 'paper' | 'glow' | 'bubble';
interface Weather {
  shape: Shape;
  colors: string[];
  /** Partículas por cada 100 000 px² de pantalla. */
  density: number;
  size: [number, number];
  /** Píxeles por segundo; negativo si sube. */
  speed: [number, number];
}

const WEATHER: Record<ThemeId, Weather> = {
  navidad: { shape: 'flake', colors: ['#ffffff'], density: 5, size: [1.5, 5.6], speed: [22, 62] },
  anionuevo: { shape: 'paper', colors: ['#d9ab4b', '#f2d48b', '#8d9be8', '#ffffff'], density: 3.4, size: [3, 6], speed: [30, 62] },
  patrias: { shape: 'paper', colors: ['#d91f34', '#ffffff', '#d91f34'], density: 3.2, size: [3, 6], speed: [28, 58] },
  primavera: { shape: 'petal', colors: ['#f39ab8', '#f9bfd0', '#e97fa3'], density: 2.6, size: [4, 8], speed: [18, 42] },
  criolla: { shape: 'glow', colors: ['#ff9a3d', '#e2701c', '#ffc36b'], density: 2.8, size: [1.8, 4], speed: [-34, -12] },
  lavanda: { shape: 'petal', colors: ['#b79be6', '#d4c0f5', '#9d7bd6'], density: 1.8, size: [3, 6], speed: [14, 32] },
  rosa: { shape: 'petal', colors: ['#ec7fa6', '#f7b3c8', '#d9527f'], density: 2, size: [4, 7.5], speed: [16, 36] },
  biblioteca: { shape: 'glow', colors: ['#c89b45', '#dcb76a'], density: 2, size: [1.2, 2.6], speed: [-14, -4] },
  toga: { shape: 'glow', colors: ['#a88f5e', '#8d1b34'], density: 1.6, size: [1.2, 2.4], speed: [-12, -4] },
  costa: { shape: 'bubble', colors: ['#3f9cbd', '#7cc4dc', '#ee8d74'], density: 1.8, size: [3, 9], speed: [-34, -12] },
};

interface Particle { x: number; y: number; size: number; speed: number; sway: number; phase: number; spin: number; color: string }

const between = ([low, high]: readonly [number, number], ratio = Math.random()) => low + (high - low) * ratio;

function draw(context: CanvasRenderingContext2D, shape: Shape, item: Particle, time: number, dark: boolean) {
  const { size } = item;
  const angle = item.phase + time * item.spin;
  context.fillStyle = item.color;
  context.beginPath();
  if (shape === 'flake') {
    // El contorno azulado deja ver la nieve sobre los fondos claros.
    context.strokeStyle = dark ? '#ffffff' : '#7fa3b5';
    if (size < 4) {
      context.arc(0, 0, size, 0, Math.PI * 2);
      context.fill();
      context.lineWidth = 0.7;
      if (!dark) context.stroke();
      return;
    }
    context.rotate(angle * 0.4);
    for (let arm = 0; arm < 6; arm += 1) {
      context.rotate(Math.PI / 3);
      context.moveTo(0, 0);
      context.lineTo(0, -size);
      context.moveTo(-size * 0.28, -size * 0.85);
      context.lineTo(0, -size * 0.55);
      context.lineTo(size * 0.28, -size * 0.85);
    }
    context.lineCap = 'round';
    context.lineWidth = 1.2;
    context.stroke();
  } else if (shape === 'petal') {
    context.rotate(angle);
    context.scale(1, 0.45 + 0.35 * Math.abs(Math.sin(angle * 1.3)));
    context.moveTo(0, -size);
    context.bezierCurveTo(size, -size * 0.7, size * 0.8, size * 0.7, 0, size);
    context.bezierCurveTo(-size * 0.8, size * 0.7, -size, -size * 0.7, 0, -size);
    context.fill();
  } else if (shape === 'paper') {
    context.rotate(angle);
    context.scale(1, Math.cos(angle * 2.2));
    context.rect(-size / 2, -size, size, size * 2);
    context.fill();
    if (!dark && item.color === '#ffffff') {
      context.strokeStyle = '#d9b9b9';
      context.lineWidth = 0.7;
      context.stroke();
    }
  } else if (shape === 'glow') {
    const alpha = context.globalAlpha * (0.55 + 0.45 * Math.sin(angle * 2));
    context.globalAlpha = alpha * 0.25;
    context.arc(0, 0, size * 2.6, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = alpha;
    context.beginPath();
    context.arc(0, 0, size, 0, Math.PI * 2);
    context.fill();
  } else {
    context.arc(0, 0, size, 0, Math.PI * 2);
    context.strokeStyle = item.color;
    context.lineWidth = 1.2;
    context.stroke();
    context.beginPath();
    context.arc(-size * 0.35, -size * 0.35, size * 0.18, 0, Math.PI * 2);
    context.fill();
  }
}

/** Nieve, pétalos, papelitos o burbujas por toda la pantalla, según el tema. */
export default function Ambience() {
  const { state, activeTheme } = useApp();
  const { effects, darkMode } = state.settings;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !effects) return undefined;
    const weather = WEATHER[activeTheme];
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let particles: Particle[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;

    const paint = (now: number, elapsed: number) => {
      context.clearRect(0, 0, width, height);
      for (const item of particles) {
        item.y += item.speed * elapsed;
        if (item.y > height + 12) item.y = -12;
        if (item.y < -12) item.y = height + 12;
        const x = item.x + Math.sin(now / 1600 + item.phase) * item.sway;
        context.save();
        context.globalAlpha = 0.8;
        context.translate(x, item.y);
        draw(context, weather.shape, item, now / 1000, darkMode);
        context.restore();
      }
    };

    const loop = (now: number) => {
      frame = window.requestAnimationFrame(loop);
      if (now - last < 30) return;
      const elapsed = Math.min(0.1, (now - last) / 1000);
      last = now;
      paint(now, elapsed);
    };

    const start = () => {
      window.cancelAnimationFrame(frame);
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(110, Math.round((width * height * weather.density) / 100_000));
      particles = Array.from({ length: count }, () => {
        // Las partículas chicas se mueven más lento, como si estuvieran lejos.
        const depth = Math.random() ** 1.8;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          size: between(weather.size, depth),
          speed: between(weather.speed, weather.speed[0] < 0 ? 1 - depth : depth),
          sway: 8 + Math.random() * 22,
          phase: Math.random() * Math.PI * 2,
          spin: 0.3 + Math.random() * 0.9,
          color: weather.colors[Math.floor(Math.random() * weather.colors.length)],
        };
      });
      if (calm.matches) paint(0, 0);
      else frame = window.requestAnimationFrame(loop);
    };

    start();
    window.addEventListener('resize', start);
    calm.addEventListener('change', start);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', start);
      calm.removeEventListener('change', start);
    };
  }, [activeTheme, darkMode, effects]);

  return effects ? <canvas ref={canvasRef} className="ambience" aria-hidden="true" /> : null;
}
