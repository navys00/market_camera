import { getDatabase } from '../db/database';

export type Store = {
  id: number;
  name: string;
  address: string | null;
};

export async function listStores(): Promise<Store[]> {
  const db = await getDatabase();
  return db.getAllAsync<Store>(
    'SELECT id, name, address FROM stores ORDER BY name ASC'
  );
}

export async function createStore(
  name: string,
  address?: string | null
): Promise<number> {
  const db = await getDatabase();
  const r = await db.runAsync(
    'INSERT INTO stores (name, address) VALUES (?, ?)',
    name.trim(),
    address ?? null
  );
  return r.lastInsertRowId;
}

export async function updateStore(
  id: number,
  name: string,
  address?: string | null
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE stores SET name = ?, address = ? WHERE id = ?',
    name.trim(),
    address ?? null,
    id
  );
}

export async function deleteStore(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM stores WHERE id = ?', id);
}

export async function getRecentStoreIds(limit: number): Promise<number[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ store_id: number }>(
    `SELECT store_id FROM receipts
     GROUP BY store_id
     ORDER BY MAX(purchased_at) DESC
     LIMIT ?`,
    limit
  );
  return rows.map((r: { store_id: number }) => r.store_id);
}
