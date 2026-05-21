import { compareTwoStrings } from 'string-similarity';
import { APP_CONFIG } from '../config/defaults';
import { normalizeProductKey } from '../parser/normalize';

export type AliasRow = {
  id: number;
  productId: number;
  rawName: string;
  normalizedKey: string;
  displayName: string;
};

export function findBestProductMatch(
  rawName: string,
  aliases: AliasRow[]
): { productId: number; score: number } | null {
  const key = normalizeProductKey(rawName);
  if (!key) return null;

  let best: { productId: number; score: number } | null = null;
  for (const a of aliases) {
    const score = compareTwoStrings(key, a.normalizedKey);
    if (score >= APP_CONFIG.fuzzyMatchThreshold) {
      if (!best || score > best.score) {
        best = { productId: a.productId, score };
      }
    }
  }
  return best;
}

export function findSimilarProducts(
  rawName: string,
  aliases: AliasRow[],
  limit = 3
): { productId: number; displayName: string; score: number }[] {
  const key = normalizeProductKey(rawName);
  const scored = aliases.map((a) => ({
    productId: a.productId,
    displayName: a.displayName,
    score: compareTwoStrings(key, a.normalizedKey),
  }));
  const seen = new Set<number>();
  return scored
    .filter((s) => s.score > 0.5)
    .sort((a, b) => b.score - a.score)
    .filter((s) => {
      if (seen.has(s.productId)) return false;
      seen.add(s.productId);
      return true;
    })
    .slice(0, limit);
}
