import * as SQLite from 'expo-sqlite';
import { MIGRATION_SQL } from './schema';
import type { AppDatabase } from './database.types';

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<AppDatabase> {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('receipt_prices.db');
  await db.execAsync(MIGRATION_SQL);
  return db;
}

export async function clearAllData(): Promise<void> {
  const database = await getDatabase();
  await database.execAsync(`
    DELETE FROM purchase_lines;
    DELETE FROM receipt_photos;
    DELETE FROM receipts;
    DELETE FROM product_aliases;
    DELETE FROM products;
    DELETE FROM stores;
  `);
}
