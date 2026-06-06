import { openDB } from 'idb';

interface QueuedMutation {
  id: string;
  url: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  body?: string;
  timestamp: number;
}

const DB_NAME = 'trama-offline';
const STORE_NAME = 'queue';
const DB_VERSION = 1;

async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    },
  });
}

export async function queueMutation(mutation: Omit<QueuedMutation, 'id' | 'timestamp'>): Promise<void> {
  const db = await getDb();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await db.put(STORE_NAME, { ...mutation, id, timestamp: Date.now() });
}

export async function processQueue(): Promise<{ success: number; failed: number }> {
  const db = await getDb();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  const all: QueuedMutation[] = await store.getAll();
  
  let success = 0;
  let failed = 0;

  for (const m of all) {
    try {
      const res = await fetch(m.url, {
        method: m.method,
        headers: m.body ? { 'Content-Type': 'application/json' } : {},
        body: m.body,
      });
      if (res.ok) {
        await store.delete(m.id);
        success++;
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }

  return { success, failed };
}

export async function pendingCount(): Promise<number> {
  const db = await getDb();
  const tx = db.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  return store.count();
}
