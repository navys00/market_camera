import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import { MIGRATION_SQL } from './schema';
import type { AppDatabase, SQLiteRunResult } from './database.types';

const STORAGE_KEY = 'receipt_prices_sqljs_v1';

let dbInstance: SqlJsDatabase | null = null;

function persist(db: SqlJsDatabase): void {
  const binary = db.export();
  let binaryString = '';
  for (let i = 0; i < binary.length; i++) {
    binaryString += String.fromCharCode(binary[i]);
  }
  localStorage.setItem(STORAGE_KEY, btoa(binaryString));
}

function loadFromStorage(): Uint8Array | undefined {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return undefined;
  const binaryString = atob(raw);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function runMigration(db: SqlJsDatabase): void {
  const statements = MIGRATION_SQL.split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.toUpperCase().startsWith('PRAGMA'));
  for (const sql of statements) {
    db.run(sql);
  }
}

class WebSqlDatabase implements AppDatabase {
  constructor(private db: SqlJsDatabase) {}

  async execAsync(source: string): Promise<void> {
    const statements = source
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const sql of statements) {
      this.db.run(sql);
    }
    persist(this.db);
  }

  async getAllAsync<T>(
    source: string,
    ...params: (string | number | null)[]
  ): Promise<T[]> {
    const stmt = this.db.prepare(source);
    try {
      stmt.bind(params);
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  async getFirstAsync<T>(
    source: string,
    ...params: (string | number | null)[]
  ): Promise<T | null> {
    const rows = await this.getAllAsync<T>(source, ...params);
    return rows[0] ?? null;
  }

  async runAsync(
    source: string,
    ...params: (string | number | null)[]
  ): Promise<SQLiteRunResult> {
    const stmt = this.db.prepare(source);
    stmt.bind(params);
    stmt.step();
    stmt.free();
    const idRow = this.db.exec('SELECT last_insert_rowid() as id');
    const lastInsertRowId =
      (idRow[0]?.values[0]?.[0] as number | undefined) ?? 0;
    const changes = this.db.getRowsModified();
    persist(this.db);
    return { lastInsertRowId, changes };
  }
}

export async function getDatabase(): Promise<AppDatabase> {
  if (dbInstance) {
    return new WebSqlDatabase(dbInstance);
  }

  const SQL = await initSqlJs({
    locateFile: (file) => `https://sql.js.org/dist/${file}`,
  });

  const saved = loadFromStorage();
  dbInstance = saved ? new SQL.Database(saved) : new SQL.Database();
  if (!saved) {
    runMigration(dbInstance);
    persist(dbInstance);
  }

  return new WebSqlDatabase(dbInstance);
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
