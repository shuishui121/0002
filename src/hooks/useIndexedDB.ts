import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { DefenseScheme, Timeline, Wave, UnitType, UNIT_CONFIGS } from '@/types';

interface MoziDB extends DBSchema {
  schemes: {
    key: number;
    value: DefenseScheme & { attacks?: any[] };
    indexes: { 'by-updatedAt': number; 'by-name': string };
  };
}

const DB_NAME = 'mozi_defense';
const STORE = 'schemes';
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<MoziDB>> | null = null;

function createDefaultTimeline(): Timeline {
  return {
    waves: [],
    zoom: 1,
    panOffset: 0,
    totalDuration: 300,
  };
}

function migrateAttackToWave(attack: any, index: number): Wave {
  const typeMap: Record<string, UnitType> = {
    ladder: 'ladder',
    battering_ram: 'battering_ram',
    infantry: 'infantry',
    mound: 'infantry',
  };

  const unitType = typeMap[attack.type] || 'infantry';
  const cfg = UNIT_CONFIGS[unitType];

  return {
    id: `migrated_${attack.id || index}`,
    name: attack.name || `迁移波次 ${index + 1}`,
    startTime: attack.startTime || index * 30,
    units: [
      { type: unitType, count: attack.count || 10 },
    ],
    yPosition: 10 + index * 50,
  };
}

function migrateScheme(scheme: DefenseScheme & { attacks?: any[] }): DefenseScheme {
  if (scheme.timeline && scheme.timeline.waves) {
    return scheme as DefenseScheme;
  }

  const timeline: Timeline = createDefaultTimeline();

  if (scheme.attacks && scheme.attacks.length > 0) {
    timeline.waves = scheme.attacks.map((attack, index) => migrateAttackToWave(attack, index));
    timeline.totalDuration = Math.max(300, Math.max(...timeline.waves.map(w => w.startTime)) + 60);
  }

  if (!scheme.wallMaxHp) {
    scheme.wallMaxHp = 5000;
  }

  if (!scheme.wallHeight) {
    scheme.wallHeight = 70;
  }

  if (!scheme.wallWidth) {
    scheme.wallWidth = 100;
  }

  (scheme as any).weapons = (scheme as any).weapons?.map((w: any) => {
    if (w.maxAmmo === undefined) {
      w.maxAmmo = w.ammo || 50;
    }
    if (w.reloadTime === undefined) {
      w.reloadTime = 8;
    }
    delete w.currentAmmo;
    delete w.lastFireTime;
    delete w.isReloading;
    delete w.reloadStartTime;
    delete w.ammo;
    return w;
  }) || [];

  return {
    ...scheme,
    timeline,
  } as DefenseScheme;
}

function getDB(): Promise<IDBPDatabase<MoziDB>> {
  if (!dbPromise) {
    dbPromise = openDB<MoziDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          const store = db.createObjectStore(STORE, {
            keyPath: 'id',
            autoIncrement: true,
          });
          store.createIndex('by-updatedAt', 'updatedAt');
          store.createIndex('by-name', 'name');
        }

        if (oldVersion < 2) {
          const store = db.transaction(STORE, 'readwrite').store;
          store.openCursor().then(function migrateCursor(cursor) {
            if (!cursor) return;
            const migrated = migrateScheme(cursor.value);
            cursor.update(migrated as any);
            return cursor.continue().then(migrateCursor);
          });
        }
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
    await db.put(STORE, toSave as any);
    return scheme.id;
  }
  const id = await db.add(STORE, toSave as any);
  return id as number;
}

export async function getAllSchemes(): Promise<DefenseScheme[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex(STORE, 'by-updatedAt');
  return all.reverse().map(migrateScheme) as DefenseScheme[];
}

export async function deleteScheme(id: number): Promise<void> {
  const db = await getDB();
  await db.delete(STORE, id);
}

export async function getScheme(id: number): Promise<DefenseScheme | undefined> {
  const db = await getDB();
  const scheme = await db.get(STORE, id);
  return scheme ? migrateScheme(scheme) as DefenseScheme : undefined;
}
