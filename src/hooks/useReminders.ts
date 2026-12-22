import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getTodayInLima } from '../utils/dates';
import { getDaysUntil, getDeadlines } from '../utils/deadlines';

const LAST_KEY = 'jurisplanner-reminder';

async function show(title: string, body: string) {
  const options = { body, icon: '/icons/icon-192.png', tag: 'jurisplanner-plazos' };
  const registration = await navigator.serviceWorker?.getRegistration();
  if (registration) await registration.showNotification(title, options);
  else new Notification(title, options);
}

/** Una vez al día, al abrir la web o mientras sigue abierta, avisa de lo que vence hoy y mañana. */
export default function useReminders() {
  const { state, appReady } = useApp();

  useEffect(() => {
    if (!appReady || !state.settings.reminders || !('Notification' in window)) return undefined;
    const check = () => {
      const today = getTodayInLima();
      if (Notification.permission !== 'granted' || localStorage.getItem(LAST_KEY) === today) return;
      const deadlines = getDeadlines(state, today);
      const titles = (day: number) => deadlines.filter((item) => getDaysUntil(item.date, today) === day).map((item) => item.title);
      const [dueToday, dueTomorrow] = [titles(0), titles(1)];
      if (!dueToday.length && !dueTomorrow.length) return;
      localStorage.setItem(LAST_KEY, today);
      const body = [
        dueToday.length ? `Hoy: ${dueToday.join(', ')}` : '',
        dueTomorrow.length ? `Mañana: ${dueTomorrow.join(', ')}` : '',
      ].filter(Boolean).join('\n');
      show('Tus plazos', body).catch((error: unknown) => console.error('No se pudo mostrar el recordatorio.', error));
    };
    check();
    const timer = window.setInterval(check, 15 * 60_000);
    return () => window.clearInterval(timer);
  }, [appReady, state]);
}
