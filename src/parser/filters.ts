const JUNK_SUBSTRINGS = [
  'итого',
  'сумма чека',
  'к оплате',
  'ндс',
  'сно',
  ' инн ',
  'огрн',
  'ооо',
  'спасибо',
  'карта',
  'сдача',
  'кассир',
  'смена',
  'егаис',
  'фискальн',
  'сайт фнс',
  'скидка',
  'акция',
  'выгода',
  'рн ккт',
  'фн ',
  'фд ',
  'фп ',
  'ккт',
];

export function isJunkLine(line: string): boolean {
  const t = line.trim();
  if (t.length < 3 && !/\d/.test(t)) return true;
  if (/^[\d\s\-=]+$/.test(t)) return true;

  const lower = ` ${t.toLowerCase()} `;
  if (JUNK_SUBSTRINGS.some((s) => lower.includes(s))) return true;
  if (/^чек\s*[№#]?\s*\d/i.test(t)) return true;
  if (/^\d{2}[./]\d{2}[./]\d{2,4}(\s+\d{1,2}:\d{2})?\s*$/.test(t)) return true;

  return false;
}
