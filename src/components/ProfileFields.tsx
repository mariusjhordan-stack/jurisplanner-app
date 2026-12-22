import { CAREERS } from '../utils/career';

export interface Profile { name: string; career: string; legalTools: boolean }

export default function ProfileFields({ value, onChange }: { value: Profile; onChange: (value: Profile) => void }) {
  return (
    <>
      <label className="field-label !mb-0">Tu nombre o apodo
        <input className="input-field mt-2 !font-normal" value={value.name} maxLength={40} autoComplete="given-name" onChange={(event) => onChange({ ...value, name: event.target.value })} />
      </label>
      <label className="field-label !mb-0">Tu carrera
        <input className="input-field mt-2 !font-normal" value={value.career} maxLength={80} list="career-options" onChange={(event) => onChange({ ...value, career: event.target.value })} />
        <datalist id="career-options">{CAREERS.map((career) => <option key={career} value={career} />)}</datalist>
      </label>
      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--primary)]" checked={value.legalTools} onChange={(event) => onChange({ ...value, legalTools: event.currentTarget.checked })} />
        <span className="text-sm"><span className="block font-medium text-ink">Herramientas de Derecho</span><span className="block text-muted">Locuciones, fichas de casos y cálculo de plazos hábiles.</span></span>
      </label>
    </>
  );
}
