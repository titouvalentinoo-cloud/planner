const DB_NAME = 'deutsch-plan-files-db';
const STORE_NAME = 'files';
const DB_VERSION = 1;

export interface StoredFileRecord {
  id: string;
  name: string;
  mimeType: string;
  data: Blob;
  createdAt: string;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

export async function saveUploadedFile(file: File): Promise<{
  id: string;
  name: string;
  mimeType: string;
}> {
  const db = await openDatabase();
  const id = `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const record: StoredFileRecord = {
    id,
    name: file.name,
    mimeType: file.type || (file.name.endsWith('.pdf') ? 'application/pdf' : 'text/html'),
    data: file,
    createdAt: new Date().toISOString(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save file'));
  });

  db.close();
  return { id, name: record.name, mimeType: record.mimeType };
}

export async function getStoredFile(id: string): Promise<StoredFileRecord | null> {
  const db = await openDatabase();
  const result = await new Promise<StoredFileRecord | null>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve((req.result as StoredFileRecord | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Failed to read file'));
  });
  db.close();
  return result;
}

export async function deleteStoredFile(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete file'));
  });
  db.close();
}
