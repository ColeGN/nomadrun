import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { migrations } from './migrations';

/** The part of expo-sqlite the tracker uses. */
export type Database = Pick<
  SQLiteDatabase,
  'execAsync' | 'runAsync' | 'getAllAsync' | 'getFirstAsync'
>;

export async function migrate(db: Database) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  for (let version = row?.user_version ?? 0; version < migrations.length; version++) {
    await db.execAsync(
      `BEGIN; ${migrations[version]} PRAGMA user_version = ${version + 1}; COMMIT;`,
    );
  }
}

export async function openTrackingDatabase(): Promise<Database> {
  const db = await openDatabaseAsync('nomadrun-tracking.db');
  await migrate(db);
  return db;
}
