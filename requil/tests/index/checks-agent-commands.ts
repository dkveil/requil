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
  const unknown = await runCli(['list', dir, 'no-such-kind']);
  const listed = all.out.split('\n').filter((line) => line.startsWith(`${LIST_KIND}/`)).length;
  const expected = countKindRows(dir, LIST_KIND);
  const total = (JSON.parse(json.out) as { total: number }).total;
  console.log(`list: ${listed} of ${expected} ${LIST_KIND} rows, json total ${total}, page: ${paged.out.split('\n').filter(Boolean).length} lines, unknown kind: code ${unknown.code}`);
  if (all.code !== 0 || listed !== expected || total !== expected) problems.push('list does not return all entities of the kind');
  if (!paged.out.includes('next: --offset 5')) problems.push('list does not paginate');
  if (unknown.code !== 1 || !unknown.out.includes(LIST_KIND)) problems.push('list with an unknown kind does not suggest kinds');
  return problems;
};

export const checkNewCommand = async (root: string, sourceDir: string): Promise<string[]> => {
  const problems: string[] = [];
  const registry = join(root, 'registry-new.yaml');
  const fromTemplate = join(root, 'new-from-template');
  const fromCopy = join(root, 'new-from-copy');
  const created = await runCli(['new', fromTemplate, '--id', 'new-template', '--name', 'New from template', '--template', 'empty', '--registry', registry]);
  const copied = await runCli(['new', fromCopy, '--id', 'new-copy', '--name', 'New copy', '--copy', sourceDir, '--registry', registry]);
  const duplicate = await runCli(['new', join(root, 'new-duplicate'), '--id', 'new-template', '--name', 'Duplicate', '--registry', registry]);
  const check = await runCli(['check', fromTemplate]);
  const verify = await runCli(['index', fromCopy, '--verify']);
  const registryText = existsSync(registry) ? readFileSync(registry, 'utf8') : '';
  const copyFiles = ['AGENTS.md', 'CLAUDE.md', 'INDEX.md', 'kinds', 'views'].filter((name) => existsSync(join(fromCopy, name)));
  console.log(`new: template ${created.code}, copy ${copied.code} (${copyFiles.length}/5 files), duplicate ${duplicate.code}, check ${check.code}, index --verify of the copy ${verify.code}`);
  if (created.code !== 0 || copied.code !== 0 || check.code !== 0 || verify.code !== 0) problems.push('new: the project was not created correctly');
  if (copyFiles.length !== 5 || existsSync(join(fromCopy, 'entities'))) problems.push('new --copy: wrong set of files (AGENTS.md, CLAUDE.md, kinds, views, no entities)');
  if (!registryText.includes('path: new-from-template') || !registryText.includes('path: new-from-copy')) problems.push('new: no entries in the registry');
  if (duplicate.code !== 1 || existsSync(join(root, 'new-duplicate'))) problems.push('new: a duplicate id was not rejected');
  return problems;
};
