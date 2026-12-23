import { useState } from 'react';
import { X } from 'lucide-react';
import { useApp, useAppActions } from '../context/AppContext';
import { formatDateLong, formatDateShort } from '../utils/dates';
import { calculateLegalDeadline } from '../utils/legalDeadlines';
import GrowingField from './GrowingField';

export default function LegalCalculator({ today }: { today: string }) {
  const { state } = useApp();
  const { addTask, updateCollection } = useAppActions();
  const [notified, setNotified] = useState(today);
  const [amount, setAmount] = useState('5');
  const [mode, setMode] = useState<'habiles' | 'calendario'>('habiles');
  const [extra, setExtra] = useState('');
  const [title, setTitle] = useState('');
  const [saved, setSaved] = useState('');
  const days = Number(amount);
  const valid = Boolean(notified) && Number.isInteger(days) && days >= 1 && days <= 365;
  const result = valid ? calculateLegalDeadline(notified, days, mode, state.extraHolidays) : null;
  const holidays = result?.skipped.filter(({ reason }) => reason !== 'Sábado' && reason !== 'Domingo') ?? [];
  const weekend = (result?.skipped.length ?? 0) - holidays.length;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="card grid gap-5 sm:!p-6">
        <label className="field-label !mb-0">Día de la notificación<input type="date" value={notified} onChange={(event) => { setNotified(event.target.value); setSaved(''); }} className="input-field mt-2 !font-normal" /></label>
        <label className="field-label !mb-0">Días de plazo<input type="number" min={1} max={365} value={amount} onChange={(event) => { setAmount(event.target.value); setSaved(''); }} className="input-field mt-2 !font-normal" /></label>
        <fieldset><legend className="field-label">Se cuentan</legend><div className="flex gap-2">{([['habiles', 'Días hábiles'], ['calendario', 'Días calendario']] as const).map(([value, label]) => <button key={value} type="button" className="choice flex-1" aria-pressed={mode === value} onClick={() => { setMode(value); setSaved(''); }}>{label}</button>)}</div></fieldset>
        <div>
          <label className="field-label" htmlFor="extra-holiday">Añadir otro día inhábil</label>
          <div className="flex gap-2">
            <input id="extra-holiday" type="date" value={extra} onChange={(event) => setExtra(event.target.value)} className="input-field" />
            <button type="button" className="btn-secondary text-sm" disabled={!extra} onClick={() => { updateCollection((current) => ({ extraHolidays: [...new Set([...current.extraHolidays, extra])].sort() })); setExtra(''); }}>Añadir</button>
          </div>
          {state.extraHolidays.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{state.extraHolidays.map((date) => <button key={date} type="button" className="choice inline-flex items-center gap-1.5" aria-label={`Quitar ${formatDateLong(date)}`} onClick={() => updateCollection((current) => ({ extraHolidays: current.extraHolidays.filter((item) => item !== date) }))}>{formatDateShort(date)} <X size={14} aria-hidden="true" /></button>)}</div>}
        </div>
      </div>
      <div>
        <div className="night-panel p-6 sm:p-8" aria-live="polite">
          {result ? (
            <>
              <p className="outlook-soft text-sm">Tu plazo vence el</p>
              <p className="mt-1 font-serif text-4xl leading-tight sm:text-5xl">{formatDateLong(result.date)}</p>
              <p className="outlook-soft mt-1">de {result.date.slice(0, 4)}</p>
              <p className="mt-5 text-sm leading-relaxed">El conteo empieza al día siguiente de la notificación.{weekend > 0 ? ` Se saltaron ${weekend} ${weekend === 1 ? 'día' : 'días'} de fin de semana.` : ''}</p>
              {holidays.length > 0 && <ul className="mt-3 space-y-1 text-sm">{holidays.map(({ date, reason }) => <li key={date}><strong>{formatDateShort(date)}</strong> {reason}</li>)}</ul>}
              <form className="mt-6 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); addTask({ title: title.trim() || 'Plazo legal', completed: false, dueDate: result.date, priority: 'alta', tagId: 'personal' }); setTitle(''); setSaved('Guardado en Tareas.'); }}>
                <GrowingField value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Nombre del plazo" aria-label="Nombre del plazo" className="input-field min-w-0 flex-1 basis-40" />
                <button type="submit" className="btn-night is-lit">Guardar en Tareas</button>
              </form>
              {saved && <p role="status" className="mt-2 text-sm">{saved}</p>}
            </>
          ) : <p>Escribe una fecha y un plazo de 1 a 365 días.</p>}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted">Es una ayuda para estudiar. Incluye los feriados nacionales vigentes en 2026. No incluye suspensiones del Poder Judicial, días no laborables por decreto ni los cambios de feriados propuestos para 2027: añádelos a mano y confirma siempre con la norma.</p>
      </div>
    </div>
  );
}
