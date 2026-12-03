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
  const findKind = await runCli(['find', dir, 'konto', '--kind', 'nie-ma']);
  const findKey = await runCli(['find', dir, 'Upraszcza mapowanie']);
  return report('przegląd (zapytania)', [
    { name: 'nieznana flaga daje kod 1', ok: flag.code === 1 && flag.out.includes('--frobnicate') },
    { name: 'literówka flagi podpowiada --rel', ok: typo.code === 1 && typo.out.includes('--rel') },
    { name: 'warunek z przodkiem w entities.tsv', ok: lineOf(entities, 'step/ref-14\t').endsWith('\t+feature/dash-deadlines +feature/start-screen^') },
    { name: 'alternatywa osadzeń w entities.tsv', ok: lineOf(entities, 'external/authorization_server\t').endsWith('\t+feature/auth-local|+feature/auth-server') },
    { name: 'card wymienia oba osadzenia', ok: card.out.includes('osadzenia (2') && card.out.includes('feature/auth-local (') && card.out.includes('feature/auth-server (') },
    { name: 'show pokazuje oba osadzenia', ok: show.out.includes('osadzony w feature/auth-local') && show.out.includes('osadzony w feature/auth-server') },
    { name: 'edges.tsv ma kolumnę warunek', ok: edges.startsWith('z\tścieżka\trelacja\tdo\twarunek\n') },
    { name: 'krawędź z nakładki ma warunek', ok: edges.includes('external/backoffice-app-js\tlinks.table\tref\ttable/material\t+feature/materials-table\n') },
    { name: 'refs pokazuje warunek', ok: material.out.includes('[+feature/materials-table]') },
    { name: 'cel z # zawsze item', ok: !edges.split('\n').some((line) => line.split('\t')[2] === 'ref' && (line.split('\t')[3] ?? '').includes('#')) },
    { name: 'refs elementu filtruje', ok: element.code === 0 && element.out.includes('do: table/account#fields.email') && !element.out.includes('#fields.uuid') },
    { name: 'card elementu', ok: elementCard.code === 0 && elementCard.out.startsWith('adres: table/account#fields.email') && !elementCard.out.includes('przodkowie') },
    { name: 'nieistniejący element: kod 1 z podpowiedzią', ok: missingElement.code === 1 && missingElement.out.includes('table/account#fields.email') },
    { name: '--json zwarty i z limitem', ok: json.out.trim().split('\n').length === 1 && !json.out.includes('\n ') && (JSON.parse(json.out) as { items: unknown[] }).items.length === 5 },
    { name: '--json w budżecie', ok: jsonBudget.out.length <= 400 + 1 },
    { name: '--limit 0 bez pętli', ok: count.out.includes('razem:') && !count.out.includes('dalej') },
    { name: 'card podpowiada resztę grupy', ok: cardLimited.out.includes('reszta: bp refs . table/account --in --rel') },
    { name: 'impact bez pustych grup', ok: !/\(0\)\n/.test(impact.out) },
    { name: 'find --kind nieznany: kod 1', ok: findKind.code === 1 && findKind.out.includes('Rodzaje:') },
    { name: 'find z kluczem elementu', ok: findKey.out.includes('\tcolumns.id.note') },
  ]);
};

export const checkReviewHierarchy = async (modelDir: string): Promise<string[]> => {
  const path = await runCli(['path', modelDir, 'decision/d-integracja-obr']);
  const subtree = await runCli(['subtree', modelDir, 'stage/E0', '--depth', '1', '--limit', '100']);
  const tree = read(modelDir, 'index/tree.tsv');
  const index = read(modelDir, 'INDEX.md');
  return report('przegląd (hierarchia z rodzica)', [
    { name: 'path przez parent', ok: path.code === 0 && path.out.startsWith('0\tstage/E0\t') && path.out.includes('1\tdecision/d-integracja-obr') },
    { name: 'subtree etapu', ok: subtree.code === 0 && subtree.out.includes('  table/organizations') },
    { name: 'tree.tsv', ok: tree.includes('decision/d-integracja-obr\t1\tstage/E0') },
    { name: 'INDEX.md: uses i bp', ok: index.includes('`panel` -> `../reference-project`') && index.includes('`bp` = `node ') && !index.includes('Warunek') },
  ]);
};

const PANEL_NOTE = 'entities/lane/panel.md';
const SYSTEM_KIND = 'kinds/system.yaml';
const DUPLICATE_ANCHOR_STEP = 'entities/step/dup-anchor.md';
const LEGACY_TABLE = 'entities/migration-table/legacy-accountants.md';

const breakCopy = (dir: string) => {
  appendFileSync(join(dir, PANEL_NOTE), '\n[[table/account#fields.nope]] `[[table/nie-ma]]` [[nope:table/x]] [[table/account#fields.email]]\n\n```\n[[table/tez-nie-ma]]\n```\n');
  writeFileSync(join(dir, SYSTEM_KIND), read(dir, SYSTEM_KIND).replace(/^summary: .*$/m, 'summary: "{name}"'));
  writeFileSync(join(dir, DUPLICATE_ANCHOR_STEP), '---\nid: dup-anchor\nkind: screen\ntitle: Drugi ekran z tą samą kotwicą\nanchor: hub\n---\n');
  writeFileSync(join(dir, LEGACY_TABLE), read(dir, LEGACY_TABLE).replace('target: account.id', 'target: acount.id'));
};

const countCode = (text: string, code: string) => text.split('\n').filter((line) => line.endsWith(`[${code}]`)).length;

export const checkReviewFindings = async (dir: string): Promise<string[]> => {
  const clean = await runCli(['check', dir, '--no-write']);
  breakCopy(dir);
  const broken = await runCli(['check', dir]);
  const edges = read(dir, 'index/edges.tsv');
  const codes = ['link-missing', 'link-alias', 'summary-short', 'ref-by-ambiguous', 'ref-loose-suspect'].map((code) => `${code} ${countCode(broken.out, code)}`);
  console.log(`znaleziska po psuciu kopii: ${codes.join(', ')}`);
  return report('przegląd (znaleziska)', [
    { name: 'oryginał bez ostrzeżeń streszczeń', ok: !/\[summary-/.test(clean.out) },
    { name: 'link do brakującego elementu', ok: countCode(broken.out, 'link-missing') === 1 },
    { name: 'wikilink w kodzie pominięty', ok: !broken.out.includes('nie-ma]]') && !broken.out.includes('tez-nie-ma') },
    { name: 'nieznany alias', ok: countCode(broken.out, 'link-alias') === 1 },
    { name: 'link do elementu', ok: edges.includes('lane/panel\t(notatki)\tlink\ttable/account#fields.email\t') },
    { name: 'summary-short', ok: countCode(broken.out, 'summary-short') > 0 },
    { name: 'ref-by-ambiguous', ok: countCode(broken.out, 'ref-by-ambiguous') > 0 },
    { name: 'ref-loose-suspect', ok: countCode(broken.out, 'ref-loose-suspect') === 1 },
    { name: 'wzmianki bez list słownikowych', ok: !edges.includes('fields.registration_source.values\tmention') },
  ]);
};
