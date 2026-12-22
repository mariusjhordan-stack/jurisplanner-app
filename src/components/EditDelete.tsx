import { Pencil, Trash2 } from 'lucide-react';

/** Los mismos dos botones en todo lo que se puede corregir o borrar. */
export default function EditDelete({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <span className="flex shrink-0">
      <button type="button" className="icon-button" onClick={onEdit} aria-label={`Editar ${name}`}><Pencil size={15} aria-hidden="true" /></button>
      <button type="button" className="icon-button" onClick={onDelete} aria-label={`Eliminar ${name}`}><Trash2 size={15} aria-hidden="true" /></button>
    </span>
  );
}
