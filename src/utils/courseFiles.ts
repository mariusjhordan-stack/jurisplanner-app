/** PDF y fotos de cada curso. Viven en este navegador: pesan demasiado para la copia o la nube. */
export interface CourseFile { id: string; courseId: string; name: string; type: string; size: number; addedAt: string; blob: Blob }

export const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const MAX_FILE_SIZE = 30 * 1024 * 1024;
const STORE = 'archivos';

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('jurisplanner-files', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('No se pudieron abrir los archivos.'));
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error('No se pudo guardar el archivo.'));
    });
  } finally {
    database.close();
  }
}

export const getCourseFiles = () => run<CourseFile[]>('readonly', (store) => store.getAll());
export const saveCourseFile = (file: CourseFile) => run('readwrite', (store) => store.put(file));
export const deleteCourseFile = (id: string) => run('readwrite', (store) => store.delete(id));
export const clearCourseFiles = () => run('readwrite', (store) => store.clear());

export function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
