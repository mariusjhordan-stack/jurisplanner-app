import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

/** Ocho segundos para recuperar lo borrado. Se detiene mientras se apunta o se enfoca. */
export default function UndoToast() {
  const { undo } = useApp();
  const timer = useRef<number | undefined>(undefined);
  const stop = () => window.clearTimeout(timer.current);
  const start = () => { stop(); if (undo) timer.current = window.setTimeout(undo.dismiss, 8000); };
  useEffect(() => {
    if (!undo) return;
    timer.current = window.setTimeout(undo.dismiss, 8000);
    return () => window.clearTimeout(timer.current);
  }, [undo]);

  return (
    <div role="status" className="undo-slot">
      {undo && (
        <div className="undo-toast" onPointerEnter={stop} onPointerLeave={start} onFocus={stop} onBlur={start}>
          <span className="flex-1">{undo.label}</span>
          <button type="button" className="undo-action" onClick={undo.run}>Deshacer</button>
          <button type="button" className="grid h-10 w-10 place-items-center" onClick={undo.dismiss} aria-label="Cerrar aviso"><X size={16} aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
