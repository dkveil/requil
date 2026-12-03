import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { runCli } from './run-cli';

const LIST_KIND = 'table';

const countKindRows = (dir: string, kind: string) =>
  readFileSync(join(dir, 'index/entities.tsv'), 'utf8')
    .split('\n')
    .filter((line) => line.startsWith(`${kind}/`)).length;

export const checkListCommand = async (dir: string): Promise<string[]> => {
  const problems: string[] = [];
  const all = await runCli(['list', dir, LIST_KIND, '--limit', '1000', '--budget', '1000000']);
  const paged = await runCli(['list', dir, LIST_KIND, '--limit', '5']);
  const json = await runCli(['list', dir, LIST_KIND, '--json', '--limit', '2']);
  const unknown = await runCli(['list', dir, 'nie-ma-rodzaju']);
  const listed = all.out.split('\n').filter((line) => line.startsWith(`${LIST_KIND}/`)).length;
  const expected = countKindRows(dir, LIST_KIND);
  const total = (JSON.parse(json.out) as { total: number }).total;
  console.log(`list: ${listed} z ${expected} wierszy ${LIST_KIND}, json total ${total}, strona: ${paged.out.split('\n').filter(Boolean).length} linii, nieznany rodzaj: kod ${unknown.code}`);
  if (all.code !== 0 || listed !== expected || total !== expected) problems.push('list nie zwraca wszystkich bytów rodzaju');
  if (!paged.out.includes('dalej: --offset 5')) problems.push('list nie stronicuje');
  if (unknown.code !== 1 || !unknown.out.includes(LIST_KIND)) problems.push('list z nieznanym rodzajem nie podpowiada rodzajów');
  return problems;
};

export const checkNewCommand = async (root: string, sourceDir: string): Promise<string[]> => {
  const problems: string[] = [];
  const registry = join(root, 'registry-new.yaml');
  const fromTemplate = join(root, 'new-from-template');
  const fromCopy = join(root, 'new-from-copy');
  const created = await runCli(['new', fromTemplate, '--id', 'new-template', '--name', 'Nowy z szablonu', '--template', 'empty', '--registry', registry]);
  const copied = await runCli(['new', fromCopy, '--id', 'new-copy', '--name', 'Nowa kopia', '--copy', sourceDir, '--registry', registry]);
  const duplicate = await runCli(['new', join(root, 'new-duplicate'), '--id', 'new-template', '--name', 'Duplikat', '--registry', registry]);
  const check = await runCli(['check', fromTemplate]);
  const verify = await runCli(['index', fromCopy, '--verify']);
  const registryText = existsSync(registry) ? readFileSync(registry, 'utf8') : '';
  const copyFiles = ['AGENTS.md', 'CLAUDE.md', 'INDEX.md', 'kinds', 'views'].filter((name) => existsSync(join(fromCopy, name)));
  console.log(`new: szablon ${created.code}, kopia ${copied.code} (${copyFiles.length}/5 plików), duplikat ${duplicate.code}, check ${check.code}, index --verify kopii ${verify.code}`);
  if (created.code !== 0 || copied.code !== 0 || check.code !== 0 || verify.code !== 0) problems.push('new: projekt nie powstał poprawnie');
  if (copyFiles.length !== 5 || existsSync(join(fromCopy, 'entities'))) problems.push('new --copy: zły zestaw plików (AGENTS.md, CLAUDE.md, rodzaje, widoki, bez bytów)');
  if (!registryText.includes('path: new-from-template') || !registryText.includes('path: new-from-copy')) problems.push('new: brak wpisów w rejestrze');
  if (duplicate.code !== 1 || existsSync(join(root, 'new-duplicate'))) problems.push('new: duplikat id nie został odrzucony');
  return problems;
};
