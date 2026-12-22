import { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { downloadBackup, needsBackup, snoozeBackup } from '../utils/backup';

export default function BackupReminder() {
  const { state } = useApp();
  const [closed, setClosed] = useState(false);
  if (closed || !needsBackup(state)) return null;
  return (
    <aside className="card mb-5 flex flex-wrap items-center gap-3 !p-4" aria-label="Recordatorio de copia">
      <ShieldCheck size={22} className="shrink-0 text-primary" aria-hidden="true" />
      <p className="min-w-0 flex-1 basis-56 text-sm text-ink">Tus datos viven solo en este navegador. Descarga una copia para no perderlos.</p>
      <button type="button" className="btn-primary text-sm" onClick={() => { downloadBackup(state); setClosed(true); }}>Descargar copia</button>
      <button type="button" className="icon-button" onClick={() => { snoozeBackup(); setClosed(true); }} aria-label="Recordar en una semana"><X size={17} aria-hidden="true" /></button>
    </aside>
  );
}
