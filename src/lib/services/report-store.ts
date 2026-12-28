// Keep binary data out of the JSON dashboard and its localStorage quota.
const database = 'careline.reports.v1';
const store = 'reports';

async function transaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const request = run(tx.objectStore(store));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export const reportStore = {
  async save(id: string, files: File[]) {
    try {
      await transaction('readwrite', (s) => s.add(files, id));
    } catch {
      throw Error(
        'Could not store the reports. Check available browser storage or choose smaller files.',
      );
    }
  },
  async read(id: string): Promise<File[]> {
    const files = await transaction('readonly', (s) => s.get(id));
    if (!Array.isArray(files) || !files.length)
      throw Error('Reports are unavailable in this browser.');
    return files;
  },
  async remove(id: string) {
    await transaction('readwrite', (s) => s.delete(id));
  },
};
