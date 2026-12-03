import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { runCli, tokens } from './run-cli';

type BudgetRow = { question: string; before: string; after: number; limit: number };

const ACCOUNT_IN_PATTERN = /\ttable\/account(#[^\t]*)?\t[^\t]*$/;
const ACCOUNT_WHOLE_PATTERN = /\ttable\/account\t[^\t]*$/;

const edgesGrep = (dir: string, pattern: RegExp) =>
  readFileSync(join(dir, 'index/edges.tsv'), 'utf8')
    .split('\n')
    .filter((line) => pattern.test(line))
    .join('\n');

export const checkBudgets = async (dir: string): Promise<string[]> => {
  const refs = await runCli(['refs', dir, 'table/account', '--in']);
  const impact = await runCli(['impact', dir, 'self-signup']);
  const path = await runCli(['path', dir, 'step/bulk-summary']);
  const rows: BudgetRow[] = [
    { question: 'mapa projektu (INDEX.md)', before: '17 797 (INDEX.md + FORMAT.md)', after: tokens(readFileSync(join(dir, 'INDEX.md'), 'utf8')), limit: 1200 },
    { question: 'kto wskazuje na table/account (cały byt): grep edges.tsv', before: '20 800 (46 plików)', after: tokens(edgesGrep(dir, ACCOUNT_WHOLE_PATTERN)), limit: 1000 },
    { question: 'kto wskazuje na table/account z kolumnami: grep edges.tsv', before: '20 800 (46 plików)', after: tokens(edgesGrep(dir, ACCOUNT_IN_PATTERN)), limit: 1600 },
    { question: 'kto wskazuje na table/account: refs --in', before: '20 800 (46 plików)', after: tokens(refs.out), limit: 1000 },
    { question: 'co zmienia self-signup: impact', before: '4 900 (18 plików)', after: tokens(impact.out), limit: 600 },
    { question: 'gałąź do step/bulk-summary: path', before: '13 700 (90 plików)', after: tokens(path.out), limit: 200 },
  ];
  console.log('| pytanie | przed (tokeny) | po (tokeny) | limit |');
  console.log('| --- | --- | --- | --- |');
  for (const row of rows) console.log(`| ${row.question} | ${row.before} | ${row.after} | ${row.limit} |`);
  const problems = rows.filter((row) => row.after > row.limit).map((row) => `budżet przekroczony: ${row.question} (${row.after} > ${row.limit})`);
  if ([refs, impact, path].some((run) => run.code !== 0)) problems.push('komenda zapytania zakończona kodem różnym od 0');
  if (!refs.out.includes('step/login-verify')) problems.push('refs --in table/account nie pokazuje step/login-verify');
  if (!path.out.includes('step/login-form')) problems.push('path step/bulk-summary nie zaczyna się od step/login-form');
  return problems;
};
