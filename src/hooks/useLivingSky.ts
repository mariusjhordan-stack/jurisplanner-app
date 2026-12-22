import { useEffect } from 'react';
import { getHourInLima } from '../utils/dates';

export function getSky(hour: number): 'amanecer' | 'dia' | 'tarde' | 'noche' {
  if (hour >= 5 && hour < 8) return 'amanecer';
  if (hour >= 8 && hour < 16) return 'dia';
  if (hour >= 16 && hour < 19) return 'tarde';
  return 'noche';
}

/** El cielo sigue la hora del día y los dibujos se mueven un poco con el puntero. */
export default function useLivingSky() {
  useEffect(() => {
    const root = document.documentElement;
    const update = () => { root.dataset.sky = getSky(getHourInLima()); };
    update();
    const timer = window.setInterval(update, 60_000);

    const calm = window.matchMedia('(prefers-reduced-motion: reduce), (hover: none)');
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      const stage = event.target instanceof Element ? event.target.closest<HTMLElement>('.home-hero, .page-banner') : null;
      if (!stage || calm.matches || frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const box = stage.getBoundingClientRect();
        stage.style.setProperty('--px', ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
        stage.style.setProperty('--py', ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.clearInterval(timer);
      window.cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);
}
