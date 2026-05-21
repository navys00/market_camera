import { APP_CONFIG } from '@/config/defaults';
import { isJunkLine } from './filters';
import { normalizeLine, parseNumberToken } from './normalize';
import type { Confidence, OcrLine, ParsedLineItem, ParsedReceipt, Unit } from './types';

const DATE_RE =
  /(\d{2}[./]\d{2}[./]\d{2,4})|(\d{4}-\d{2}-\d{2})/;
const TOTAL_RE =
  /^(итого|сумма\s*чека|к\s*оплате|сумма)\s*[:=]?\s*([\d\s.,]+)/iu;
const WEIGHT_PRICE_RE =
  /(\d+(?:[.,]\d+)?)\s*(?:кг|г|гр)\s*[xх*×]\s*(\d+(?:[.,]\d+)?)/i;
const PRICE_END_RE = /([\d]+[.,][\d]{2})\s*(?:руб|₽|р\.?)?\s*$/i;
const QTY_X_RE =
  /(\d+(?:[.,]\d+)?)\s*(?:кг|г|гр|л|мл|шт)?\s*[xх*×]\s*(\d+(?:[.,]\d+)?)/i;
const WEIGHT_RE = /(\d+(?:[.,]\d+)?)\s*(кг|г|гр)\b/i;

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function extractDate(lines: string[]): string | undefined {
  for (const line of lines.slice(0, 25)) {
    const m = line.match(DATE_RE);
    if (!m) continue;
    const raw = m[1] ?? m[2];
    const parts = raw.includes('-')
      ? raw.split('-')
      : raw.split(/[./]/);
    if (parts.length !== 3) continue;
    let [d, mo, y] = parts.map((p) => parseInt(p, 10));
    if (raw.includes('-')) {
      [y, mo, d] = [parts[0], parts[1], parts[2]].map((p) => parseInt(p, 10));
    }
    if (y < 100) y += 2000;
    if (d > 0 && d <= 31 && mo >= 1 && mo <= 12) {
      return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }
  return undefined;
}

function extractTotal(lines: string[]): number | undefined {
  for (const line of lines) {
    const m = line.match(TOTAL_RE);
    if (m) {
      const n = parseNumberToken(m[2]);
      if (n != null) return n;
    }
  }
  return undefined;
}

function parseLineItem(
  line: string,
  lineIndex: number
): ParsedLineItem | null {
  const weightPrice = line.match(WEIGHT_PRICE_RE);
  if (weightPrice) {
    let qty = parseNumberToken(weightPrice[1]) ?? 1;
    if (/\bг\b|\bгр\b/i.test(line) && !/кг/i.test(weightPrice[0])) {
      qty = qty / 1000;
    }
    const prices = [...line.matchAll(/(\d+[.,]\d{2})/g)].map((m) =>
      parseNumberToken(m[1])
    );
    const lineTotal = prices.length ? prices[prices.length - 1]! : null;
    if (lineTotal == null) return null;
    const name = line
      .replace(WEIGHT_PRICE_RE, '')
      .replace(PRICE_END_RE, '')
      .replace(/(\d+[.,]\d{2})/g, '')
      .trim();
    if (name.length < 2) return null;
    return {
      rawName: name,
      quantity: qty,
      unit: 'kg',
      lineTotal,
      unitPrice: qty > 0 ? roundMoney(lineTotal / qty) : lineTotal,
      confidence: 'high',
      sourceLineIndexes: [lineIndex],
    };
  }

  const qtyMatch = line.match(QTY_X_RE);
  if (qtyMatch) {
    const qty = parseNumberToken(qtyMatch[1]) ?? 1;
    const unitPrice = parseNumberToken(qtyMatch[2]);
    const prices = [...line.matchAll(/(\d+[.,]\d{2})/g)].map((m) =>
      parseNumberToken(m[1])
    );
    const lineTotal = prices.length ? prices[prices.length - 1]! : null;
    if (unitPrice == null && lineTotal == null) return null;
    const lt = lineTotal ?? roundMoney(qty * (unitPrice ?? 0));
    const up = unitPrice ?? (qty > 0 ? roundMoney(lt / qty) : lt);
    const name = line
      .replace(QTY_X_RE, '')
      .replace(PRICE_END_RE, '')
      .replace(/(\d+[.,]\d{2})/g, '')
      .trim();
    if (name.length < 2) return null;
    const weight = line.match(WEIGHT_RE);
    const unit: Unit = weight ? 'kg' : 'pcs';
    return {
      rawName: name,
      quantity: qty,
      unit,
      lineTotal: lt,
      unitPrice: up,
      confidence: 'high',
      sourceLineIndexes: [lineIndex],
    };
  }

  const endPrice = line.match(PRICE_END_RE);
  if (!endPrice) return null;
  const lineTotal = parseNumberToken(endPrice[1]);
  if (lineTotal == null) return null;

  let name = line.slice(0, endPrice.index).trim();
  let qty = 1;
  let unit: Unit = 'pcs';

  const weight = name.match(WEIGHT_RE);
  if (weight) {
    qty = parseNumberToken(weight[1]) ?? 1;
    if (/\bг\b|\bгр\b/i.test(weight[2]) && !/кг/i.test(weight[2])) {
      qty = qty / 1000;
    }
    unit = 'kg';
    name = name.replace(WEIGHT_RE, '').trim();
  } else {
    const qtyStart = name.match(/^(\d+(?:[.,]\d+)?)\s+(.+)$/);
    if (qtyStart) {
      qty = parseNumberToken(qtyStart[1]) ?? 1;
      name = qtyStart[2];
    }
  }

  if (name.length < 2) return null;
  const unitPrice = qty > 0 ? roundMoney(lineTotal / qty) : lineTotal;
  const confidence: Confidence =
    weight || qty > 1 ? 'high' : 'medium';

  return {
    rawName: name.replace(/\*+$/, '').trim(),
    quantity: qty,
    unit,
    lineTotal,
    unitPrice,
    confidence,
    sourceLineIndexes: [lineIndex],
  };
}

export function linesFromOcr(ocrLines: OcrLine[]): string[] {
  const sorted = [...ocrLines].sort((a, b) => {
    if (a.frameIndex !== b.frameIndex) return a.frameIndex - b.frameIndex;
    const ya = a.y ?? a.lineIndex;
    const yb = b.y ?? b.lineIndex;
    return ya - yb;
  });
  return sorted.map((l) => normalizeLine(l.text)).filter(Boolean);
}

export function parseReceiptFromLines(lines: string[]): ParsedReceipt {
  const warnings: string[] = [];
  const items: ParsedLineItem[] = [];

  const purchaseDate = extractDate(lines);
  const receiptTotal = extractTotal(lines);

  lines.forEach((line, idx) => {
    if (isJunkLine(line)) return;
    const item = parseLineItem(line, idx);
    if (item) {
      items.push(item);
    } else if (line.length >= 3 && /\d/.test(line)) {
      warnings.push(`Не распознано: ${line}`);
    }
  });

  if (APP_CONFIG.validateReceiptTotal && receiptTotal != null && items.length > 0) {
    const sum = roundMoney(items.reduce((a, i) => a + i.lineTotal, 0));
    if (Math.abs(sum - receiptTotal) > 1) {
      warnings.push(
        `Сумма позиций (${sum}) не совпадает с ИТОГО (${receiptTotal})`
      );
    }
  }

  return { purchaseDate, receiptTotal, items, warnings };
}

export function parseReceiptFromOcr(ocrLines: OcrLine[]): ParsedReceipt {
  return parseReceiptFromLines(linesFromOcr(ocrLines));
}
