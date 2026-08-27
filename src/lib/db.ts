import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Database } from './database.types';

export type SyncTaskType = 'skip_daily_task' | 'submit_practice_attempt';

export interface SyncQueueItem {
  id: string; // Client-generated UUID (idempotency key)
  user_id: string;
  type: SyncTaskType;
  payload: any;
  created_at: string;
}

export interface DeadLetterQueueItem extends SyncQueueItem {
  error: string;
  failed_at: string;
}

interface DGIDBSchema extends DBSchema {
  syncQueue: {
    key: string;
    value: SyncQueueItem;
    indexes: { 'by-user': string };
  };
  deadLetterQueue: {
    key: string;
    value: DeadLetterQueueItem;
    indexes: { 'by-user': string };
  };
}

let dbPromise: Promise<IDBPDatabase<DGIDBSchema>>;

export async function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<DGIDBSchema>('dgi-offline-db', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('syncQueue')) {
          const syncStore = db.createObjectStore('syncQueue', { keyPath: 'id' });
          syncStore.createIndex('by-user', 'user_id');
        }
        if (!db.objectStoreNames.contains('deadLetterQueue')) {
          const dlqStore = db.createObjectStore('deadLetterQueue', { keyPath: 'id' });
          dlqStore.createIndex('by-user', 'user_id');
        }
      },
    });
  }
  return dbPromise;
}

export const dbOperations = {
  async enqueue(item: SyncQueueItem) {
    const db = await getDB();
    await db.put('syncQueue', item);
  },

  async dequeue(id: string) {
    const db = await getDB();
    await db.delete('syncQueue', id);
  },

  async getAllQueueItems(userId?: string) {
    const db = await getDB();
    if (userId) {
      return db.getAllFromIndex('syncQueue', 'by-user', userId);
    }
    return db.getAll('syncQueue');
  },

  async moveToDeadLetter(item: SyncQueueItem, errorMessage: string) {
    const db = await getDB();
    const tx = db.transaction(['syncQueue', 'deadLetterQueue'], 'readwrite');
    const dlqItem: DeadLetterQueueItem = {
      ...item,
      error: errorMessage,
      failed_at: new Date().toISOString(),
    };
    await tx.objectStore('syncQueue').delete(item.id);
    await tx.objectStore('deadLetterQueue').put(dlqItem);
    await tx.done;
  }
};
