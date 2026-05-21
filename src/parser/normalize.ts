import { APP_CONFIG } from '@/config/defaults';

export function normalizeLine(text: string): string {
  return text
    .replace(/\u00a0/g, ' ')
    .replace(/[\x00-\x1f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeProductKey(name: string): string {
  let s = name.toLowerCase().replace(/ё/g, 'е');
  s = s.replace(/[^\p{L}\p{N}\s]/gu, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  if (APP_CONFIG.stripWeightFromMatching) {
    s = s.replace(/\b\d+([.,]\d+)?\s*(кг|г|гр|л|мл|шт|%)\b/gi, '');
    s = s.replace(/\s+/g, ' ').trim();
  }
  return s;
}

export function parseNumberToken(token: string): number | null {
  const t = token.replace(/\s/g, '').replace(',', '.').replace(/[^\d.]/g, '');
  if (!t || t === '.') return null;
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : null;
}
