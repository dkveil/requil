import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { OUT_DIR } from './paths.mjs';
import { SCOPES } from './snapshot.mjs';

const REPORT_LIMIT_PER_SCOPE = 50;
const VALUE_PREVIEW_CHARS = 180;
const CONSOLE_ERROR_PREVIEW = 10;

const preview = (value) => {
  if (value === undefined) return '(none)';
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
    `parity: mode ${result.mode}, browser ${result.engine}`,
    `states: ${result.states.length}, scopes: ${result.scopes.join(',')}, comparisons: ${result.compared}, time: ${(result.durationMs / 1000).toFixed(1)} s`,
    `differences: ${result.differences.length}`,
    ...result.scopes.filter((scope) => scope in counts).map((scope) => `  ${scope}: content ${counts[scope].content}, geometry ${counts[scope].geometry}`),
    ...result.sides.map((side) => `console errors [${side.label}]: ${side.errors.length}${side.errors.length ? `\n    ${side.errors.slice(0, CONSOLE_ERROR_PREVIEW).join('\n    ')}` : ''}`),
    `harness errors: ${result.harnessErrors.length}${result.harnessErrors.length ? `\n    ${result.harnessErrors.slice(0, CONSOLE_ERROR_PREVIEW).join('\n    ')}` : ''}`,
    `overlaps [${result.overlapSide}]: ${result.overlaps.length}${result.overlaps.length ? `\n    ${result.overlaps.slice(0, CONSOLE_ERROR_PREVIEW).map((item) => `${item.state} ${item.where}: ${item.pairs.slice(0, 3).join(', ')}`).join('\n    ')}` : ''}`,
    `RESULT: ${isPassing(result) ? 'OK' : 'FAIL'}`,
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
    '# Parity report',
    '',
    `- Mode: ${result.mode}`,
    `- Sides: ${result.sides.map((side) => side.label).join(' vs ')}`,
    `- Browser: ${result.engine}`,
    `- States (${result.states.length}): ${result.states.join(', ')}`,
    `- Comparisons: ${result.compared}, time: ${(result.durationMs / 1000).toFixed(1)} s`,
    `- Result: ${isPassing(result) ? 'OK' : 'FAIL'}`,
    '',
    '| Scope | Content | Geometry |',
    '| --- | --- | --- |',
    ...result.scopes.filter((scope) => scope in counts).map((scope) => `| ${scope} | ${counts[scope].content} | ${counts[scope].geometry} |`),
    '',
    ...result.sides.flatMap((side) => [`Console errors [${side.label}]: ${side.errors.length}`, ...side.errors.slice(0, REPORT_LIMIT_PER_SCOPE).map((error) => `- ${error}`), '']),
    `Harness errors: ${result.harnessErrors.length}`,
    ...result.harnessErrors.slice(0, REPORT_LIMIT_PER_SCOPE).map((error) => `- ${error}`),
    '',
    `Overlaps [${result.overlapSide}]: ${result.overlaps.length}`,
    ...result.overlaps.slice(0, REPORT_LIMIT_PER_SCOPE).map((item) => `- \`${item.state}\` ${item.where}: ${item.pairs.join(', ')}`),
    '',
    ...SCOPES.flatMap((scope) => scopeSection(scope, result.differences)),
  ];
  await mkdir(OUT_DIR, { recursive: true });
  const path = join(OUT_DIR, 'report.md');
  await writeFile(path, `${lines.join('\n')}\n`);
  return path;
};
