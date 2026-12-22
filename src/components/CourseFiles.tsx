import { useEffect, useRef, useState } from 'react';
import { Download, FileText, Trash2, Upload, X } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { deleteCourseFile, FILE_TYPES, formatSize, MAX_FILE_SIZE, saveCourseFile, type CourseFile } from '../utils/courseFiles';

function Thumbnail({ file }: { file: CourseFile }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!image.current) return undefined;
    const url = URL.createObjectURL(file.blob);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return file.type.startsWith('image/')
    ? <img ref={image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
    : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><FileText size={21} aria-hidden="true" /></span>;
}

function openFile(file: CourseFile, download: boolean) {
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement('a');
  link.href = url;
  if (download) link.download = file.name;
  else link.target = '_blank';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Archivos de un curso. Sin curso, los que quedaron de cursos eliminados: solo se ven o se borran. */
export default function CourseFiles({ title, courseId, files, onChange, onClose }: { title: string; courseId: string | null; files: CourseFile[]; onChange: () => Promise<void>; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);

  const add = async (selected: File[]) => {
    if (!courseId) return;
    const rejected: string[] = [];
    try {
      for (const file of selected) {
        if (!FILE_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE) rejected.push(file.name);
        else await saveCourseFile({ id: uuidv4(), courseId, name: file.name, type: file.type, size: file.size, addedAt: new Date().toISOString(), blob: file });
      }
      setMessage(rejected.length ? `No se añadió ${rejected.join(', ')}. Usa PDF o fotos de hasta 30 MB.` : '');
    } catch (error) {
      console.error('No se pudo guardar el archivo.', error);
      setMessage('No se pudo guardar. Puede que falte espacio en este dispositivo.');
    }
    await onChange();
  };

  const remove = async (file: CourseFile) => {
    if (!window.confirm(`¿Eliminar «${file.name}»? No se puede deshacer.`)) return;
    try {
      await deleteCourseFile(file.id);
    } catch (error) {
      console.error('No se pudo eliminar el archivo.', error);
      setMessage('No se pudo eliminar el archivo.');
    }
    await onChange();
  };

  return (
    <dialog ref={dialog} className="choice-dialog files-dialog" aria-labelledby="files-title" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id="files-title" className="min-w-0 break-words text-2xl text-ink">{title}</h2>
          <button type="button" className="icon-button shrink-0" aria-label="Cerrar archivos" onClick={() => dialog.current?.close()}><X size={18} aria-hidden="true" /></button>
        </div>
        {files.length > 0 ? (
          <ul className="task-list mt-4">
            {files.map((file) => (
              <li key={file.id} className="flex items-center gap-3 p-3">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Abrir ${file.name}`} onClick={() => openFile(file, false)}>
                  <Thumbnail file={file} />
                  <span className="min-w-0"><span className="block truncate text-sm font-medium text-ink">{file.name}</span><span className="block text-sm text-muted">{formatSize(file.size)}</span></span>
                </button>
                <button type="button" className="icon-button" aria-label={`Descargar ${file.name}`} onClick={() => openFile(file, true)}><Download size={16} aria-hidden="true" /></button>
                <button type="button" className="icon-button" aria-label={`Eliminar ${file.name}`} onClick={() => void remove(file)}><Trash2 size={16} aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 text-sm text-ink">Guarda aquí el sílabo, tus lecturas y las fotos de la pizarra.</p>}
        {courseId && (
          <>
            <button type="button" className="btn-primary mt-4 inline-flex items-center gap-2 text-sm" onClick={() => input.current?.click()}><Upload size={16} aria-hidden="true" /> Añadir PDF o fotos</button>
            <input ref={input} type="file" multiple accept={FILE_TYPES.join(',')} className="hidden" aria-label="Archivos del curso" onChange={(event) => { const selected = [...event.currentTarget.files ?? []]; event.currentTarget.value = ''; void add(selected); }} />
          </>
        )}
        {message && <p role="alert" className="mt-3 text-sm text-ink">{message}</p>}
        <p className="mt-4 text-sm leading-relaxed text-muted">Se guardan solo en este dispositivo. No van en la copia de seguridad, así que conserva los originales.</p>
      </div>
    </dialog>
  );
}
