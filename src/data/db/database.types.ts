export type SQLiteRunResult = {
  lastInsertRowId: number;
  changes: number;
};

export interface AppDatabase {
  execAsync(source: string): Promise<void>;
  getAllAsync<T>(
    source: string,
    ...params: (string | number | null)[]
  ): Promise<T[]>;
  getFirstAsync<T>(
    source: string,
    ...params: (string | number | null)[]
  ): Promise<T | null>;
  runAsync(
    source: string,
    ...params: (string | number | null)[]
  ): Promise<SQLiteRunResult>;
}
