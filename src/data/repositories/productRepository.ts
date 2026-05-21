import { getDatabase } from '../db/database';
import type { AliasRow } from '../../domain/productMatcher';
import { normalizeProductKey } from '../../parser/normalize';

export type ProductListItem = {
  id: number;
  displayName: string;
  lastUnitPrice: number | null;
  lastPurchasedAt: string | null;
  lastStoreName: string | null;
};

export async function listProducts(search?: string): Promise<ProductListItem[]> {
  const db = await getDatabase();
  const q = search?.trim()
    ? `%${search.trim().toLowerCase()}%`
    : null;
  const sql = `
    SELECT p.id, p.display_name as displayName,
      (SELECT pl.unit_price FROM purchase_lines pl
       JOIN receipts r ON r.id = pl.receipt_id
       WHERE pl.product_id = p.id
       ORDER BY r.purchased_at DESC LIMIT 1) as lastUnitPrice,
      (SELECT r.purchased_at FROM purchase_lines pl
       JOIN receipts r ON r.id = pl.receipt_id
       WHERE pl.product_id = p.id
       ORDER BY r.purchased_at DESC LIMIT 1) as lastPurchasedAt,
      (SELECT s.name FROM purchase_lines pl
       JOIN receipts r ON r.id = pl.receipt_id
       JOIN stores s ON s.id = r.store_id
       WHERE pl.product_id = p.id
       ORDER BY r.purchased_at DESC LIMIT 1) as lastStoreName
    FROM products p
    ${q ? 'WHERE lower(p.display_name) LIKE ?' : ''}
    ORDER BY lastPurchasedAt DESC, p.display_name ASC
  `;
  return q
    ? db.getAllAsync<ProductListItem>(sql, q)
    : db.getAllAsync<ProductListItem>(sql);
}

export async function getAllAliases(): Promise<AliasRow[]> {
  const db = await getDatabase();
  return db.getAllAsync<AliasRow>(`
    SELECT a.id, a.product_id as productId, a.raw_name as rawName,
           a.normalized_key as normalizedKey, p.display_name as displayName
    FROM product_aliases a
    JOIN products p ON p.id = a.product_id
  `);
}

export async function createProduct(
  displayName: string,
  rawAlias: string
): Promise<number> {
  const db = await getDatabase();
  const key = normalizeProductKey(displayName);
  const r = await db.runAsync(
    'INSERT INTO products (display_name, normalized_key) VALUES (?, ?)',
    displayName.trim(),
    key
  );
  const productId = r.lastInsertRowId;
  await db.runAsync(
    'INSERT INTO product_aliases (product_id, raw_name, normalized_key) VALUES (?, ?, ?)',
    productId,
    rawAlias.trim(),
    normalizeProductKey(rawAlias)
  );
  return productId;
}

export async function addAlias(
  productId: number,
  rawName: string
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO product_aliases (product_id, raw_name, normalized_key) VALUES (?, ?, ?)',
    productId,
    rawName.trim(),
    normalizeProductKey(rawName)
  );
}

export async function getProductHistory(productId: number) {
  const db = await getDatabase();
  return db.getAllAsync<{
    purchasedAt: string;
    storeId: number;
    storeName: string;
    unitPrice: number;
    quantity: number;
    unit: string;
    lineTotal: number;
  }>(
    `SELECT r.purchased_at as purchasedAt, r.store_id as storeId, s.name as storeName,
            pl.unit_price as unitPrice, pl.quantity, pl.unit, pl.line_total as lineTotal
     FROM purchase_lines pl
     JOIN receipts r ON r.id = pl.receipt_id
     JOIN stores s ON s.id = r.store_id
     WHERE pl.product_id = ?
     ORDER BY r.purchased_at ASC`,
    productId
  );
}

export async function getProductDisplayName(
  productId: number
): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ display_name: string }>(
    'SELECT display_name FROM products WHERE id = ?',
    productId
  );
  return row?.display_name ?? null;
}

export async function getLastPriceInStore(
  productId: number,
  storeId: number,
  beforeDate?: string
): Promise<number | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ unit_price: number }>(
    `SELECT pl.unit_price FROM purchase_lines pl
     JOIN receipts r ON r.id = pl.receipt_id
     WHERE pl.product_id = ? AND r.store_id = ?
     ${beforeDate ? 'AND r.purchased_at < ?' : ''}
     ORDER BY r.purchased_at DESC LIMIT 1`,
    ...(beforeDate
      ? [productId, storeId, beforeDate]
      : [productId, storeId])
  );
  return row?.unit_price ?? null;
}
