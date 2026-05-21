import * as fs from 'fs';
import * as path from 'path';
import { parseReceiptFromLines } from '../../src/parser/parseReceipt';

const FIXTURES_DIR = path.join(__dirname, 'fixtures');

type ExpectedFixture = {
  purchaseDate?: string;
  receiptTotal?: number;
  items: {
    rawName: string;
    lineTotal: number;
    quantity?: number;
    unit?: string;
  }[];
};

function loadFixture(id: string) {
  const dir = path.join(FIXTURES_DIR, id);
  const ocr = fs.readFileSync(path.join(dir, 'ocr.txt'), 'utf8');
  const expected: ExpectedFixture = JSON.parse(
    fs.readFileSync(path.join(dir, 'expected.json'), 'utf8')
  );
  const lines = ocr.split('\n').map((l) => l.trim()).filter(Boolean);
  return { lines, expected };
}

describe('parseReceiptFromLines', () => {
  const ids = fs
    .readdirSync(FIXTURES_DIR)
    .filter((f) => fs.statSync(path.join(FIXTURES_DIR, f)).isDirectory());

  it.each(ids)('fixture %s', (id) => {
    const { lines, expected } = loadFixture(id);
    const result = parseReceiptFromLines(lines);

    if (expected.purchaseDate) {
      expect(result.purchaseDate).toBe(expected.purchaseDate);
    }
    if (expected.receiptTotal != null) {
      expect(result.receiptTotal).toBeCloseTo(expected.receiptTotal, 2);
    }

    expect(result.items.length).toBe(expected.items.length);

    expected.items.forEach((exp, i) => {
      const item = result.items[i];
      const key = exp.rawName.slice(0, Math.min(6, exp.rawName.length)).toUpperCase();
      expect(item.rawName.toUpperCase()).toContain(key);
      expect(item.lineTotal).toBeCloseTo(exp.lineTotal, 2);
      if (exp.quantity != null) {
        expect(item.quantity).toBeCloseTo(exp.quantity, 3);
      }
    });
  });
});
