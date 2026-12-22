/** Los audios viven en el navegador, aparte de los demás datos: pesan demasiado para la copia o la nube. */
const DATABASE = 'jurisplanner-audio';
const STORE = 'archivos';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('No se pudo abrir la música guardada.'));
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error('No se pudo guardar la música.'));
    });
  } finally {
    database.close();
  }
}

export const saveAudio = (id: string, file: Blob) => run('readwrite', (store) => store.put(file, id));
export const readAudio = (id: string) => run<Blob | undefined>('readonly', (store) => store.get(id));
export const deleteAudio = (id: string) => run('readwrite', (store) => store.delete(id));
export const clearAudio = () => run('readwrite', (store) => store.clear());
