import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { indexFindings } from '@core/index';
import { loadProject } from '@server/project-fs';

import { readGenerated } from './project-copy';
import { runCli } from './run-cli';

const NOTE_FILE = 'entities/lane/panel.md';
const LINK_EDGE = 'lane/panel\t(notatki)\tlink\ttable/account';
const MENTION_EDGE = 'lane/panel\t(notatki)\tmention\ttable/workspace_client';

const differingFiles = (left: Record<string, string>, right: Record<string, string>) =>
  [...new Set([...Object.keys(left), ...Object.keys(right)])].filter((path) => left[path] !== right[path]);

export const checkDeterminism = async (dir: string): Promise<string[]> => {
  await runCli(['index', dir]);
  const first = readGenerated(dir);
  await runCli(['index', dir]);
  const second = readGenerated(dir);
  const differing = differingFiles(first, second);
  console.log(`determinizm: ${Object.keys(first).length} plików, różnych po drugim przebiegu: ${differing.length}`);
  return differing.length ? [`indeks niedeterministyczny: ${differing.join(', ')}`] : [];
};

const edgesText = (dir: string) => readFileSync(join(dir, 'index/edges.tsv'), 'utf8');

export const checkFreshnessAndLinks = async (dir: string): Promise<string[]> => {
  const problems: string[] = [];
  const fresh = await runCli(['index', dir, '--verify']);
  appendFileSync(join(dir, NOTE_FILE), '\nZobacz [[table/account]] i tabelę workspace_client.\n');
  const stale = await runCli(['index', dir, '--verify']);
  const staleCheck = await runCli(['check', dir, '--no-write']);
  await runCli(['index', dir]);
  const refreshed = await runCli(['index', dir, '--verify']);
  console.log(`świeżość: przed zmianą ${fresh.code}, po zmianie ${stale.code} (check --no-write ${staleCheck.code}), po index ${refreshed.code}`);
  if (fresh.code !== 0 || stale.code !== 1 || staleCheck.code !== 1 || refreshed.code !== 0) problems.push('wykrywanie nieaktualnego indeksu nie działa');
  if (!staleCheck.out.includes('index-stale')) problems.push('check --no-write nie zgłasza index-stale');
  const edges = edgesText(dir);
  if (!edges.includes(LINK_EDGE)) problems.push('brak krawędzi link z wikilinka');
  if (!edges.includes(MENTION_EDGE)) problems.push('brak krawędzi mention');
  appendFileSync(join(dir, NOTE_FILE), '\nZepsuty [[table/nie-ma-takiej]].\n');
  const findings = indexFindings(loadProject(dir)).filter((finding) => finding.code === 'link-missing');
  const broken = await runCli(['check', dir]);
  console.log(`wikilinki: link ${edges.includes(LINK_EDGE)}, mention ${edges.includes(MENTION_EDGE)}, link-missing ${findings.length}, check z zepsutym linkiem: kod ${broken.code}`);
  if (findings.length !== 1 || broken.code !== 1) problems.push('zepsuty wikilink nie daje link-missing');
  return problems;
};

export const checkLinkedProject = async (dir: string): Promise<string[]> => {
  const problems: string[] = [];
  const index = await runCli(['index', dir]);
  const verify = await runCli(['index', dir, '--verify']);
  const find = await runCli(['find', dir, 'organiz']);
  const card = await runCli(['card', dir, 'table/organizations']);
  const refs = await runCli(['refs', dir, 'table/organizations', '--out']);
  const show = await runCli(['show', dir, 'organizations', '--brief']);
  const impact = await runCli(['impact', dir, 'anything']);
  const unknown = await runCli(['card', dir, 'table/organization']);
  console.log(`product-model: index ${index.code}, verify ${verify.code}, find ${find.code}, card ${card.code}, refs ${refs.code}, show ${show.code}, impact ${impact.code}, nieznany adres ${unknown.code}`);
  if ([index, verify, find, card, refs, show].some((run) => run.code !== 0)) problems.push('product-model: komenda zakończona błędem');
  if (!find.out.includes('table/organizations')) problems.push('product-model: find nie znajduje table/organizations');
  if (!card.out.includes('panel:table/workspace') || !refs.out.includes('panel:table/workspace')) problems.push('product-model: brak odwołania panel:table/workspace');
  if (impact.code !== 1) problems.push('product-model: impact bez przełączników powinien dać kod 1');
  if (unknown.code !== 1 || !unknown.out.includes('table/organizations')) problems.push('product-model: nieznany adres bez podpowiedzi');
  return problems;
};
