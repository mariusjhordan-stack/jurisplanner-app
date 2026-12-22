import { useId } from 'react';
import { formatDateLong, getTodayInLima } from '../utils/dates';
import { getDaysUntil, getDueLabel, getQuickDates } from '../utils/deadlines';
import DueMoon from './DueMoon';

interface DueDatePickerProps {
  value: string;
  onChange: (date: string) => void;
}

export default function DueDatePicker({ value, onChange }: DueDatePickerProps) {
  const inputId = useId();
  const today = getTodayInLima();
  const days = value ? getDaysUntil(value, today) : null;
  const options = [...getQuickDates(today), { label: 'Sin fecha', date: '' }];

  return (
    <fieldset className="min-w-0">
      <legend className="field-label">Fecha límite</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            className="choice"
            aria-pressed={value === option.date}
            onClick={() => onChange(option.date)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="sr-only" htmlFor={inputId}>Elegir otra fecha límite</label>
        <input
          id={inputId}
          type="date"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="input-field !w-auto"
        />
        {days !== null && (
          <p className="flex items-center gap-2 text-sm text-ink" aria-live="polite">
            <DueMoon days={days} size={22} />
            <span>{getDueLabel(days)}, {formatDateLong(value)}</span>
          </p>
        )}
      </div>
    </fieldset>
  );
}
