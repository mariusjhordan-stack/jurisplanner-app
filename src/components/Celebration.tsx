import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { getToday } from '../utils/dates';
import DueMoon from './DueMoon';

const STARS = Array.from({ length: 22 }, (_, index) => ({ left: (index * 37 + 9) % 100, top: (index * 53 + 7) % 78, delay: 0.25 + (index % 7) * 0.09 }));

/** Al cumplir el último hábito del día sale la luna llena. No tapa los botones y se va sola. */
export default function Celebration() {
  const { state, appReady } = useApp();
  const [visible, setVisible] = useState(false);
  const previous = useRef<{ date: string; done: boolean; habits: number } | null>(null);

  useEffect(() => {
    if (!appReady) return undefined;
    const date = getToday();
    const habits = state.habits.length;
    const done = habits > 0 && state.habits.every((habit) => habit.completedDates.includes(date));
    const before = previous.current;
    previous.current = { date, done, habits };
    // Borrar el hábito que faltaba no es cumplirlo.
    if (!done || !before || before.done || before.date !== date || before.habits !== habits) return undefined;
    const show = window.setTimeout(() => setVisible(true), 120);
    return () => window.clearTimeout(show);
  }, [appReady, state.habits]);

  useEffect(() => {
    if (!visible) return undefined;
    const hide = window.setTimeout(() => setVisible(false), 3600);
    return () => window.clearTimeout(hide);
  }, [visible]);

  return (
    <div role="status" className="celebration-slot">
      {visible && (
        <div className="celebration">
          {STARS.map((star, index) => <i key={index} style={{ left: `${star.left}%`, top: `${star.top}%`, animationDelay: `${star.delay}s` }} />)}
          <div className="celebration-moon"><DueMoon lit={1} size={190} /></div>
          <p><strong>Luna llena</strong>Cumpliste todos tus hábitos de hoy.</p>
        </div>
      )}
    </div>
  );
}
