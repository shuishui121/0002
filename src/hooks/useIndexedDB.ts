import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { DefenseScheme } from '@/types';

interface MoziDB extends DBSchema {
  schemes: {
    key: number;
    value: DefenseScheme;
    indexes: { 'by-updatedAt': number; 'by-name': string };
  };
}

const DB_NAME = 'mozi_defense';
const STORE = 'schemes';

let dbPromise: Promise<IDBPDatabase<MoziDB>> | null = null;

function getDB(): Promise<IDBPDatabase<MoziDB>> {
  if (!dbPromise) {
    dbPromise = openDB<MoziDB>(DB_NAME, 1, {
      upgrade(db) {
        const store = db.createObjectStore(STORE, {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('by-updatedAt', 'updatedAt');
        store.createIndex('by-name', 'name');
      },
    });
  }
  return dbPromise;
}

export async function saveScheme(scheme: DefenseScheme): Promise<number> {
  const db = await getDB();
  const now = Date.now();
  const toSave: DefenseScheme = {
    ...scheme,
    updatedAt: now,
    createdAt: scheme.createdAt || now,
  };
  if (scheme.id) {
    await db.put(STORE, toSave);
    return scheme.id;
  }
  const id = await db.add(STORE, toSave);
  return id as number;
}

export async function getAllSchemes(): Promise<DefenseScheme[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex(STORE, 'by-updatedAt');
  return all.reverse();
}

export async function deleteScheme(id: number): Promise<void> {
  const db = await getDB();
  await db.delete(STORE, id);
}

export async function getScheme(id: number): Promise<DefenseScheme | undefined> {
  const db = await getDB();
  return db.get(STORE, id);
}
