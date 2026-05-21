import * as FileSystem from 'expo-file-system';
import { getDatabase } from '../db/database';
import type { ParsedLineItem, ParsedReceipt } from '../../parser/types';
import {
  findBestProductMatch,
  type AliasRow,
} from '../../domain/productMatcher';
import {
  addAlias,
  createProduct,
  getAllAliases,
} from './productRepository';

export type ConfirmLineItem = ParsedLineItem & {
  productId?: number;
  linkToProductId?: number;
};

export type SaveReceiptInput = {
  storeId: number;
  purchasedAt: string;
  parsed: ParsedReceipt;
  rawOcrText: string;
  photoUris: string[];
  items: ConfirmLineItem[];
};

const PHOTOS_DIR = `${FileSystem.documentDirectory}receipt_photos/`;

async function ensurePhotosDir() {
  const info = await FileSystem.getInfoAsync(PHOTOS_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(PHOTOS_DIR, { intermediates: true });
  }
}

export async function saveReceipt(input: SaveReceiptInput): Promise<number> {
  const db = await getDatabase();
  await ensurePhotosDir();
  let aliases = await getAllAliases();

  const warningsJson = JSON.stringify(input.parsed.warnings);

  const receiptResult = await db.runAsync(
    `INSERT INTO receipts (store_id, purchased_at, total, raw_ocr_text, parse_warnings)
     VALUES (?, ?, ?, ?, ?)`,
    input.storeId,
    input.purchasedAt,
    input.parsed.receiptTotal ?? null,
    input.rawOcrText,
    warningsJson
  );
  const receiptId = receiptResult.lastInsertRowId;

  for (let i = 0; i < input.photoUris.length; i++) {
    const src = input.photoUris[i];
    const dest = `${PHOTOS_DIR}${receiptId}_${i}.jpg`;
    await FileSystem.copyAsync({ from: src, to: dest });
    await db.runAsync(
      'INSERT INTO receipt_photos (receipt_id, frame_index, file_path) VALUES (?, ?, ?)',
      receiptId,
      i,
      dest
    );
  }

  for (const item of input.items) {
    let productId = item.linkToProductId ?? item.productId;

    if (!productId) {
      const match = findBestProductMatch(item.rawName, aliases);
      if (match) {
        productId = match.productId;
        await addAlias(productId, item.rawName);
      } else {
        productId = await createProduct(item.rawName, item.rawName);
        aliases = await getAllAliases();
      }
    } else if (!item.productId) {
      await addAlias(productId, item.rawName);
    }

    const qty = item.quantity ?? 1;
    const unit = item.unit ?? 'pcs';
    const unitPrice =
      item.unitPrice ??
      (qty > 0 ? Math.round((item.lineTotal / qty) * 100) / 100 : item.lineTotal);

    await db.runAsync(
      `INSERT INTO purchase_lines
       (receipt_id, product_id, quantity, unit, line_total, unit_price, confidence)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      receiptId,
      productId,
      qty,
      unit,
      item.lineTotal,
      unitPrice,
      item.confidence
    );
  }

  return receiptId;
}

export async function exportAllData(): Promise<object> {
  const db = await getDatabase();
  const stores = await db.getAllAsync('SELECT * FROM stores');
  const products = await db.getAllAsync('SELECT * FROM products');
  const aliases = await db.getAllAsync('SELECT * FROM product_aliases');
  const receipts = await db.getAllAsync('SELECT * FROM receipts');
  const photos = await db.getAllAsync('SELECT * FROM receipt_photos');
  const lines = await db.getAllAsync('SELECT * FROM purchase_lines');

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    stores,
    products,
    product_aliases: aliases,
    receipts,
    receipt_photos: photos,
    purchase_lines: lines,
  };
}
