import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { runCli } from './run-cli';

type Check = { name: string; ok: boolean };

const read = (dir: string, file: string) => readFileSync(join(dir, file), 'utf8');

const lineOf = (text: string, prefix: string) => text.split('\n').find((line) => line.startsWith(prefix)) ?? '';

const report = (label: string, checks: Check[]) => {
  const failed = checks.filter((check) => !check.ok);
  console.log(`${label}: ${checks.length - failed.length}/${checks.length}`);
  return failed.map((check) => `${label}: ${check.name}`);
};

export const checkReviewQueries = async (dir: string): Promise<string[]> => {
  const flag = await runCli(['refs', dir, 'table/account', '--frobnicate']);
  const typo = await runCli(['refs', dir, 'table/account', '--rell', 'ref']);
  const entities = read(dir, 'index/entities.tsv');
  const edges = read(dir, 'index/edges.tsv');
  const card = await runCli(['card', dir, 'external/authorization_server']);
  const show = await runCli(['show', dir, 'external/authorization_server']);
  const material = await runCli(['refs', dir, 'table/material', '--in']);
  const element = await runCli(['refs', dir, 'table/account#fields.email', '--in']);
  const elementCard = await runCli(['card', dir, 'table/account#fields.email']);
  const missingElement = await runCli(['refs', dir, 'table/account#fields.emial']);
  const json = await runCli(['refs', dir, 'table/account', '--in', '--json', '--limit', '5']);
  const jsonBudget = await runCli(['refs', dir, 'table/account', '--in', '--json', '--budget', '400']);
  const count = await runCli(['refs', dir, 'table/account', '--in', '--limit', '0']);
  const cardLimited = await runCli(['card', dir, 'table/account', '--limit', '2']);
  const impact = await runCli(['impact', dir, 'self-signup']);
  const findKind = await runCli(['find', dir, 'konto', '--kind', 'no-such-kind']);
  const findKey = await runCli(['find', dir, 'Upraszcza mapowanie']);
  return report('review (queries)', [
    { name: 'an unknown flag gives code 1', ok: flag.code === 1 && flag.out.includes('--frobnicate') },
    { name: 'a flag typo suggests --rel', ok: typo.code === 1 && typo.out.includes('--rel') },
    { name: 'condition from an ancestor in entities.tsv', ok: lineOf(entities, 'step/ref-14\t').endsWith('\t+feature/dash-deadlines +feature/start-screen^') },
    { name: 'alternative of embeddings in entities.tsv', ok: lineOf(entities, 'external/authorization_server\t').endsWith('\t+feature/auth-local|+feature/auth-server') },
    { name: 'card lists both embeddings', ok: card.out.includes('embeddings (2') && card.out.includes('feature/auth-local (') && card.out.includes('feature/auth-server (') },
    { name: 'show shows both embeddings', ok: show.out.includes('embedded in feature/auth-local') && show.out.includes('embedded in feature/auth-server') },
    { name: 'edges.tsv has the condition column', ok: edges.startsWith('from\tpath\trelation\tto\tcondition\n') },
    { name: 'an edge from an overlay has a condition', ok: edges.includes('external/backoffice-app-js\tlinks.table\tref\ttable/material\t+feature/materials-table\n') },
    { name: 'refs shows the condition', ok: material.out.includes('[+feature/materials-table]') },
    { name: 'a target with # is always item', ok: !edges.split('\n').some((line) => line.split('\t')[2] === 'ref' && (line.split('\t')[3] ?? '').includes('#')) },
    { name: 'refs of an item filters', ok: element.code === 0 && element.out.includes('to: table/account#fields.email') && !element.out.includes('#fields.uuid') },
    { name: 'card of an item', ok: elementCard.code === 0 && elementCard.out.startsWith('address: table/account#fields.email') && !elementCard.out.includes('ancestors') },
    { name: 'missing item: code 1 with a suggestion', ok: missingElement.code === 1 && missingElement.out.includes('table/account#fields.email') },
    { name: '--json compact and with a limit', ok: json.out.trim().split('\n').length === 1 && !json.out.includes('\n ') && (JSON.parse(json.out) as { items: unknown[] }).items.length === 5 },
    { name: '--json within the budget', ok: jsonBudget.out.length <= 400 + 1 },
    { name: '--limit 0 without a loop', ok: count.out.includes('total:') && !count.out.includes('next:') },
    { name: 'card hints at the rest of the group', ok: cardLimited.out.includes('rest: requil refs . table/account --in --rel') },
    { name: 'impact without empty groups', ok: !/\(0\)\n/.test(impact.out) },
    { name: 'find --kind unknown: code 1', ok: findKind.code === 1 && findKind.out.includes('Kinds:') },
    { name: 'find with the item key', ok: findKey.out.includes('\tcolumns.id.note') },
  ]);
};

export const checkReviewHierarchy = async (modelDir: string): Promise<string[]> => {
  const path = await runCli(['path', modelDir, 'decision/d-integracja-obr']);
  const subtree = await runCli(['subtree', modelDir, 'stage/E0', '--depth', '1', '--limit', '100']);
  const tree = read(modelDir, 'index/tree.tsv');
  const index = read(modelDir, 'INDEX.md');
  return report('review (hierarchy from the parent)', [
    { name: 'path through parent', ok: path.code === 0 && path.out.startsWith('0\tstage/E0\t') && path.out.includes('1\tdecision/d-integracja-obr') },
    { name: 'subtree of a stage', ok: subtree.code === 0 && subtree.out.includes('  table/organizations') },
    { name: 'tree.tsv', ok: tree.includes('decision/d-integracja-obr\t1\tstage/E0') },
    { name: 'INDEX.md: uses and requil', ok: index.includes('`panel` -> `../reference-project`') && index.includes('`requil` = `node ') && !index.includes('Condition (') },
  ]);
};

const PANEL_NOTE = 'entities/lane/panel.md';
const SYSTEM_KIND = 'kinds/system.yaml';
const DUPLICATE_ANCHOR_STEP = 'entities/step/dup-anchor.md';
const LEGACY_TABLE = 'entities/migration-table/legacy-accountants.md';

const breakCopy = (dir: string) => {
  appendFileSync(join(dir, PANEL_NOTE), '\n[[table/account#fields.nope]] `[[table/no-such]]` [[nope:table/x]] [[table/account#fields.email]]\n\n```\n[[table/also-missing]]\n```\n');
  writeFileSync(join(dir, SYSTEM_KIND), read(dir, SYSTEM_KIND).replace(/^summary: .*$/m, 'summary: "{name}"'));
  writeFileSync(join(dir, DUPLICATE_ANCHOR_STEP), '---\nid: dup-anchor\nkind: screen\ntitle: Second screen with the same anchor\nanchor: hub\n---\n');
  writeFileSync(join(dir, LEGACY_TABLE), read(dir, LEGACY_TABLE).replace('target: account.id', 'target: acount.id'));
};

const countCode = (text: string, code: string) => text.split('\n').filter((line) => line.endsWith(`[${code}]`)).length;

export const checkReviewFindings = async (dir: string): Promise<string[]> => {
  const clean = await runCli(['check', dir, '--no-write']);
  breakCopy(dir);
  const broken = await runCli(['check', dir]);
  const edges = read(dir, 'index/edges.tsv');
  const codes = ['link-missing', 'link-alias', 'summary-short', 'ref-by-ambiguous', 'ref-loose-suspect'].map((code) => `${code} ${countCode(broken.out, code)}`);
  console.log(`findings after breaking the copy: ${codes.join(', ')}`);
  return report('review (findings)', [
    { name: 'the original has no summary warnings', ok: !/\[summary-/.test(clean.out) },
    { name: 'link to a missing item', ok: countCode(broken.out, 'link-missing') === 1 },
    { name: 'wikilink in code skipped', ok: !broken.out.includes('no-such]]') && !broken.out.includes('also-missing') },
    { name: 'unknown alias', ok: countCode(broken.out, 'link-alias') === 1 },
    { name: 'link to an item', ok: edges.includes('lane/panel\t(notes)\tlink\ttable/account#fields.email\t') },
    { name: 'summary-short', ok: countCode(broken.out, 'summary-short') > 0 },
    { name: 'ref-by-ambiguous', ok: countCode(broken.out, 'ref-by-ambiguous') > 0 },
    { name: 'ref-loose-suspect', ok: countCode(broken.out, 'ref-loose-suspect') === 1 },
    { name: 'mentions without dictionary lists', ok: !edges.includes('fields.registration_source.values\tmention') },
  ]);
};
