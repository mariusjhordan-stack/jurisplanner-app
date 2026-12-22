import { ArrowDown, ArrowUp } from 'lucide-react';
import { HOME_BLOCKS, normalizeHomeLayout, type HomeBlock, type HomeLayout } from '../utils/homeLayout';

export default function HomeCustomizer({ layout, onChange, onClose }: { layout: HomeLayout; onChange: (layout: HomeLayout) => void; onClose: () => void }) {
  const move = (id: HomeBlock, offset: number) => {
    const order = [...layout.order];
    const index = order.indexOf(id);
    [order[index], order[index + offset]] = [order[index + offset], order[index]];
    onChange({ ...layout, order });
  };
  const toggle = (id: HomeBlock) => onChange({ ...layout, hidden: layout.hidden.includes(id) ? layout.hidden.filter((item) => item !== id) : [...layout.hidden, id] });
  return (
    <section className="card mb-5" aria-label="Personalizar inicio">
      <h2 className="text-2xl text-ink">Tu inicio, a tu manera</h2>
      <p className="mt-1 text-sm text-muted">Marca lo que quieres ver y cámbialo de lugar. Cada bloque aparece cuando tiene algo que mostrar.</p>
      <ol className="mt-4 grid gap-x-6 md:grid-cols-2">
        {layout.order.map((id, index) => {
          const label = HOME_BLOCKS.find((block) => block.id === id)!.label;
          return (
            <li key={id} className="flex items-center gap-1 border-b border-token py-1">
              <label className="flex min-h-10 flex-1 cursor-pointer items-center gap-3 text-sm font-medium text-ink"><input type="checkbox" className="h-5 w-5 accent-[var(--primary)]" checked={!layout.hidden.includes(id)} onChange={() => toggle(id)} />{label}</label>
              <button type="button" className="icon-button disabled:opacity-30" disabled={index === 0} onClick={() => move(id, -1)} aria-label={`Subir ${label}`}><ArrowUp size={16} aria-hidden="true" /></button>
              <button type="button" className="icon-button disabled:opacity-30" disabled={index === layout.order.length - 1} onClick={() => move(id, 1)} aria-label={`Bajar ${label}`}><ArrowDown size={16} aria-hidden="true" /></button>
            </li>
          );
        })}
      </ol>
      <div className="mt-4 flex gap-2">
        <button type="button" className="btn-primary text-sm" onClick={onClose}>Listo</button>
        <button type="button" className="btn-secondary text-sm" onClick={() => onChange(normalizeHomeLayout(null))}>Volver al orden original</button>
      </div>
    </section>
  );
}
