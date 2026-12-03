import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { OUT_DIR } from './paths.mjs';
import { SCOPES } from './snapshot.mjs';

const REPORT_LIMIT_PER_SCOPE = 50;
const VALUE_PREVIEW_CHARS = 180;
const CONSOLE_ERROR_PREVIEW = 10;

const preview = (value) => {
  if (value === undefined) return '(brak)';
  const text = JSON.stringify(value);
  return text.length > VALUE_PREVIEW_CHARS ? `${text.slice(0, VALUE_PREVIEW_CHARS)}...` : text;
};

const countBy = (differences) => {
  const counts = Object.fromEntries(SCOPES.map((scope) => [scope, { content: 0, geometry: 0 }]));
  for (const item of differences) counts[item.scope][item.category] += 1;
  return counts;
};

export const isPassing = (result) =>
  !result.differences.length && !result.harnessErrors.length && !result.overlaps.length && result.sides.every((side) => !side.errors.length);

export const printSummary = (result) => {
  const counts = countBy(result.differences);
  const lines = [
    `parity: tryb ${result.mode}, przeglądarka ${result.engine}`,
    `stany: ${result.states.length}, zakresy: ${result.scopes.join(',')}, porównania: ${result.compared}, czas: ${(result.durationMs / 1000).toFixed(1)} s`,
    `różnice: ${result.differences.length}`,
    ...result.scopes.filter((scope) => scope in counts).map((scope) => `  ${scope}: treść ${counts[scope].content}, geometria ${counts[scope].geometry}`),
    ...result.sides.map((side) => `błędy konsoli [${side.label}]: ${side.errors.length}${side.errors.length ? `\n    ${side.errors.slice(0, CONSOLE_ERROR_PREVIEW).join('\n    ')}` : ''}`),
    `błędy harnessu: ${result.harnessErrors.length}${result.harnessErrors.length ? `\n    ${result.harnessErrors.slice(0, CONSOLE_ERROR_PREVIEW).join('\n    ')}` : ''}`,
    `nakładania [${result.overlapSide}]: ${result.overlaps.length}${result.overlaps.length ? `\n    ${result.overlaps.slice(0, CONSOLE_ERROR_PREVIEW).map((item) => `${item.state} ${item.where}: ${item.pairs.slice(0, 3).join(', ')}`).join('\n    ')}` : ''}`,
    `wynik: ${isPassing(result) ? 'OK' : 'BŁĄD'}`,
  ];
  console.log(lines.join('\n'));
};

const scopeSection = (scope, differences) => {
  const items = differences.filter((item) => item.scope === scope);
  if (!items.length) return [];
  return [
    `## ${scope} (${items.length})`,
    '',
    ...items.slice(0, REPORT_LIMIT_PER_SCOPE).map((item) => `- \`${item.state}\` [${item.category}] \`${item.path}\`: ${preview(item.left)} -> ${preview(item.right)}`),
    '',
  ];
};

export const writeReport = async (result) => {
  const counts = countBy(result.differences);
  const lines = [
    '# Raport parity',
    '',
    `- Tryb: ${result.mode}`,
    `- Strony: ${result.sides.map((side) => side.label).join(' vs ')}`,
    `- Przeglądarka: ${result.engine}`,
    `- Stany (${result.states.length}): ${result.states.join(', ')}`,
    `- Porównania: ${result.compared}, czas: ${(result.durationMs / 1000).toFixed(1)} s`,
    `- Wynik: ${isPassing(result) ? 'OK' : 'BŁĄD'}`,
    '',
    '| Zakres | Treść | Geometria |',
    '| --- | --- | --- |',
    ...result.scopes.filter((scope) => scope in counts).map((scope) => `| ${scope} | ${counts[scope].content} | ${counts[scope].geometry} |`),
    '',
    ...result.sides.flatMap((side) => [`Błędy konsoli [${side.label}]: ${side.errors.length}`, ...side.errors.slice(0, REPORT_LIMIT_PER_SCOPE).map((error) => `- ${error}`), '']),
    `Błędy harnessu: ${result.harnessErrors.length}`,
    ...result.harnessErrors.slice(0, REPORT_LIMIT_PER_SCOPE).map((error) => `- ${error}`),
    '',
    `Nakładania [${result.overlapSide}]: ${result.overlaps.length}`,
    ...result.overlaps.slice(0, REPORT_LIMIT_PER_SCOPE).map((item) => `- \`${item.state}\` ${item.where}: ${item.pairs.join(', ')}`),
    '',
    ...SCOPES.flatMap((scope) => scopeSection(scope, result.differences)),
  ];
  await mkdir(OUT_DIR, { recursive: true });
  const path = join(OUT_DIR, 'report.md');
  await writeFile(path, `${lines.join('\n')}\n`);
  return path;
};
