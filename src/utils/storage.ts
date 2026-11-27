import { EVENT_CONFIG } from '../config/eventConfig';
import type { ContactEntry, TeamEntry, UploadedFileMeta } from './teamAndContactLogic';
import type { PreparedRegistrationPayload } from './registrationValidation';

const CONTACTS_KEY = 'fp2026-contacts-v2';
const TEAMS_KEY = 'fp2026-teams-v1';
const REGISTRATIONS_KEY = 'fp2026-registrations-v1';

const DB_NAME = 'fp2026-uploads-db';
const DB_VERSION = 1;
const FILE_STORE = 'files';

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or restricted storage errors cleanly
  }
}

export function loadContacts(): ContactEntry[] {
  const stored = readJson<ContactEntry[] | null>(CONTACTS_KEY, null);
  if (stored === null) {
    return EVENT_CONFIG.defaultContacts.map((c) => ({ ...c }));
  }
  return stored;
}

export function saveContacts(contacts: ContactEntry[]): void {
  writeJson(CONTACTS_KEY, contacts);
}

export function loadTeams(): TeamEntry[] {
  return readJson<TeamEntry[]>(TEAMS_KEY, []);
}

export function saveTeams(teams: TeamEntry[]): void {
  writeJson(TEAMS_KEY, teams);
}

export function loadRegistrations(): PreparedRegistrationPayload[] {
  return readJson<PreparedRegistrationPayload[]>(REGISTRATIONS_KEY, []);
}

export function saveRegistrations(entries: PreparedRegistrationPayload[]): void {
  writeJson(REGISTRATIONS_KEY, entries);
}

function openFileDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FILE_STORE)) {
        db.createObjectStore(FILE_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open file database'));
  });
}

export async function persistUploadedFiles(files: File[]): Promise<UploadedFileMeta[]> {
  const timestamp = new Date().toISOString();
  const createdMetas: UploadedFileMeta[] = [];

  let db: IDBDatabase | null = null;
  try {
    db = await openFileDb();
  } catch {
    db = null;
  }

  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const id = `file-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`;
    const meta: UploadedFileMeta = {
      id,
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      uploadedAtIso: timestamp,
    };

    if (db) {
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db!.transaction(FILE_STORE, 'readwrite');
          tx.objectStore(FILE_STORE).put({ id, blob: file, meta });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } catch {
        // Keep metadata even if IndexedDB blob persistence fails
      }
    }

    createdMetas.push(meta);
  }

  if (db) {
    db.close();
  }

  return createdMetas;
}

export async function deletePersistedFile(fileId: string): Promise<void> {
  try {
    const db = await openFileDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FILE_STORE, 'readwrite');
      tx.objectStore(FILE_STORE).delete(fileId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Safe fallback if IndexedDB is unavailable
  }
}

export async function downloadPersistedFile(meta: UploadedFileMeta): Promise<boolean> {
  try {
    const db = await openFileDb();
    const record = await new Promise<{ blob?: Blob } | undefined>((resolve, reject) => {
      const tx = db.transaction(FILE_STORE, 'readonly');
      const req = tx.objectStore(FILE_STORE).get(meta.id);
      req.onsuccess = () => resolve(req.result as { blob?: Blob } | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (!record?.blob) return false;
    const url = URL.createObjectURL(record.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = meta.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}
