import { countLabel } from '@core/data';

import { flagString, type ParsedArgs } from './parse-args';

const DEFAULT_LIMIT = 40;
const DEFAULT_BUDGET_CHARS = 6000;

export type Paging = { limit: number; offset: number; budget: number; json: boolean };

const readCount = (parsed: ParsedArgs, name: string, fallback: number) => {
  const value = flagString(parsed, name);
  if (value == null) return fallback;
  const count = Number(value);
  if (!Number.isInteger(count) || count < 0) throw new Error(`--${name} needs an integer >= 0.`);
  return count;
};

export const readPaging = (parsed: ParsedArgs): Paging => ({
  limit: readCount(parsed, 'limit', DEFAULT_LIMIT),
  offset: readCount(parsed, 'offset', 0),
  budget: readCount(parsed, 'budget', DEFAULT_BUDGET_CHARS),
  json: !!parsed.flags.json,
});

export const printJson = (value: unknown) => console.log(JSON.stringify(value));

const fitBudget = (lines: string[], budget: number) => {
  const kept: string[] = [];
  let used = 0;
  for (const line of lines) {
    if (used + line.length + 1 > budget && kept.length) break;
    kept.push(line);
    used += line.length + 1;
  }
  return kept;
};

const fitJsonItems = <T>(items: T[], budget: number, wrap: (kept: T[]) => unknown) => {
  let kept = items;
  while (kept.length > 1 && JSON.stringify(wrap(kept)).length > budget) kept = kept.slice(0, Math.max(1, Math.floor(kept.length * 0.8)));
  return kept;
};

export type ListOutput<T> = { items: T[]; paging: Paging; format: (item: T) => string; header?: string[] };

const printJsonList = <T>(items: T[], paging: Paging) => {
  const page = items.slice(paging.offset, paging.offset + paging.limit);
  const wrap = (kept: T[]) => ({ total: items.length, offset: paging.offset, items: kept, next: null as number | null });
  const kept = fitJsonItems(page, paging.budget, wrap);
  const next = paging.offset + kept.length;
  printJson({ ...wrap(kept), next: paging.limit && next < items.length ? next : null });
};

export const printList = <T>({ items, paging, format, header = [] }: ListOutput<T>) => {
  if (paging.json) {
    printJsonList(items, paging);
    return;
  }
  if (!paging.limit) {
    for (const line of header) console.log(line);
    console.log(`total: ${items.length} (--limit 0 shows only the count)`);
    return;
  }
  const page = items.slice(paging.offset, paging.offset + paging.limit);
  const headerChars = header.reduce((sum, line) => sum + line.length + 1, 0);
  const body = fitBudget(page.map(format), Math.max(paging.budget - headerChars, 0));
  for (const line of [...header, ...body]) console.log(line);
  const next = paging.offset + body.length;
  if (body.length < page.length) console.log(`cut to ${countLabel(paging.budget, 'char')}; shown ${body.length} of ${items.length}; next: --offset ${next} or --budget`);
  else if (next < items.length) console.log(`shown ${body.length} of ${items.length}; next: --offset ${next}`);
};

const printJsonText = (text: string, paging: Paging) => {
  const slice = text.slice(0, paging.budget);
  printJson(slice.length < text.length ? { text: slice, truncated: true, total: text.length } : { text });
};

export const printText = (text: string, paging: Paging) => {
  if (paging.json) {
    printJsonText(text, paging);
    return;
  }
  const lines = text.split('\n');
  const kept = fitBudget(lines.slice(paging.offset), paging.budget);
  for (const line of kept) console.log(line);
  const next = paging.offset + kept.length;
  if (next < lines.length) console.log(`cut to ${countLabel(paging.budget, 'char')} (lines ${paging.offset + 1}-${next} of ${lines.length}); next: --offset ${next} or --budget`);
};

export const printJsonWithin = <T>(value: T, paging: Paging, shrink: (value: T) => T | null) => {
  let current = value;
  while (JSON.stringify(current).length > paging.budget) {
    const smaller = shrink(current);
    if (smaller == null) break;
    current = smaller;
  }
  printJson(current);
};
