import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { handleApiRequest } from '@server/api/runtime';
import { createConcept, deleteConcept, loadProject, updateConcept } from '@server/project-fs';
import { runCli } from '../index/run-cli';
import { type Check, CORE_COMMENT, KEPT_ITEM_COMMENT, LOANS_MARKER, PROJECT_ID, SAMPLE_FILES, STATUS_COMMENT, withSample } from './sample-project';

const LOCALHOST = '127.0.0.1';
const JSON_HEADERS = { 'content-type': 'application/json' };
const TRAVERSAL_ID = '../core';

const conceptText = (dir: string, id: string) => readFileSync(join(dir, 'concepts', `${id}.yaml`), 'utf8');

const featuresOf = (dir: string, id: string) => loadProject(dir).concepts.find((concept) => concept.id === id)?.features.join(',');

const keyOrder = (text: string) => (text.match(/^[a-z]+(?=:)/gm) ?? []).join(',');

const withoutSwitches = () => Object.fromEntries(Object.entries(SAMPLE_FILES).filter(([file]) => file !== 'switches.yaml'));

const checkCreate = () =>
  withSample((dir): Check[] => {
    const created = createConcept(dir, loadProject(dir), { name: 'Reading list', features: ['export', 'search'], summary: 'Things to read later.' });
    const text = created.id ? conceptText(dir, created.id) : '';
    const core = conceptText(dir, 'core');
    const second = createConcept(dir, loadProject(dir), { name: 'Reading list', features: [] });
    const unknown = createConcept(dir, loadProject(dir), { name: 'Ghosts', features: ['ghost'] });
    const unnamed = createConcept(dir, loadProject(dir), { name: '  ', features: [] });
    return [
      { label: 'createConcept: id is a slug of the name', ok: created.id === 'reading-list', detail: JSON.stringify(created) },
      { label: 'createConcept: file keys in order, draft status, block list', ok: keyOrder(text) === 'id,name,status,summary,features' && text.includes('status: draft') && text.includes('features:\n  - export\n  - search'), detail: text },
      { label: 'createConcept: features leave the other concept', ok: featuresOf(dir, 'core') === 'theme-light,theme-dark' && featuresOf(dir, 'reading-list') === 'export,search', detail: core },
      { label: 'createConcept: comments in the other file stay', ok: core.includes(CORE_COMMENT) && core.includes(STATUS_COMMENT) && core.includes(KEPT_ITEM_COMMENT), detail: core },
      { label: 'createConcept: taken id gets a suffix, empty concept is allowed', ok: second.id === 'reading-list-2', detail: JSON.stringify(second) },
      { label: 'createConcept: unknown feature is a 400', ok: unknown.error != null && unknown.status === 400 && !existsSync(join(dir, 'concepts', 'ghosts.yaml')), detail: JSON.stringify(unknown) },
      { label: 'createConcept: empty name is a 400', ok: unnamed.error != null && unnamed.status === 400 },
    ];
  });

const checkCreateWithoutSwitches = () =>
  withSample((dir): Check[] => {
    const result = createConcept(dir, loadProject(dir), { name: 'Anything', features: [] });
    return [{ label: 'createConcept: project without switches.yaml is a 400', ok: result.error != null && result.status === 400, detail: JSON.stringify(result) }];
  }, withoutSwitches());

const checkUpdate = () =>
  withSample((dir): Check[] => {
    const status = updateConcept(dir, loadProject(dir), 'core', { status: 'in-progress' });
    const afterStatus = conceptText(dir, 'core');
    updateConcept(dir, loadProject(dir), 'core', { color: '#336699', name: 'Core scope' });
    const afterColor = conceptText(dir, 'core');
    const moved = updateConcept(dir, loadProject(dir), 'core', { features: ['search', 'loans'] });
    updateConcept(dir, loadProject(dir), 'lending', { summary: '' });
    const lending = conceptText(dir, 'lending');
    const missing = updateConcept(dir, loadProject(dir), 'nowhere', { name: 'X' });
    const traversal = updateConcept(dir, loadProject(dir), TRAVERSAL_ID, { name: 'X' });
    const unknown = updateConcept(dir, loadProject(dir), 'core', { features: ['ghost'] });
    return [
      { label: 'updateConcept: status change keeps comments', ok: status.id === 'core' && afterStatus.includes(`status: in-progress ${STATUS_COMMENT}`) && afterStatus.startsWith(CORE_COMMENT) && afterStatus.includes(KEPT_ITEM_COMMENT), detail: afterStatus },
      { label: 'updateConcept: status change keeps key order', ok: keyOrder(afterStatus) === 'id,name,status,order,features', detail: afterStatus },
      { label: 'updateConcept: new key lands in its place', ok: keyOrder(afterColor) === 'id,name,status,color,order,features' && afterColor.includes('name: Core scope'), detail: afterColor },
      { label: 'updateConcept: features given move out of other concepts', ok: moved.id === 'core' && featuresOf(dir, 'core') === 'search,loans' && featuresOf(dir, 'lending') === 'reminders', detail: lending },
      { label: 'updateConcept: empty text removes the key', ok: !lending.includes('summary') },
      { label: 'updateConcept: missing concept is a 404', ok: missing.error != null && missing.status === 404 },
      { label: 'updateConcept: path traversal id is a 404', ok: traversal.error != null && traversal.status === 404 && conceptText(dir, 'core').includes('name: Core scope') },
      { label: 'updateConcept: unknown feature is a 400', ok: unknown.error != null && unknown.status === 400 },
    ];
  });

const checkDelete = () =>
  withSample((dir): Check[] => {
    const removed = deleteConcept(dir, 'lending');
    const again = deleteConcept(dir, 'lending');
    const traversal = deleteConcept(dir, '../project');
    return [
      { label: 'deleteConcept: removes the file only', ok: removed.id === 'lending' && !existsSync(join(dir, 'concepts', 'lending.yaml')) && existsSync(join(dir, 'concepts', 'core.yaml')) },
      { label: 'deleteConcept: missing concept and traversal id are 404', ok: again.error != null && again.status === 404 && traversal.error != null && traversal.status === 404 && existsSync(join(dir, 'project.yaml')) },
    ];
  });

const writeUiState = (dir: string, switches: Record<string, boolean>) => {
  mkdirSync(join(dir, 'ui'), { recursive: true });
  writeFileSync(join(dir, 'ui', 'state.json'), JSON.stringify({ switches }), 'utf8');
};

const checkCli = () =>
  withSample(async (dir): Promise<Check[]> => {
    const list = await runCli(['concept', dir]);
    const whole = await runCli(['concept', dir, 'lending']);
    const subset = await runCli(['concept', dir, 'lending', '--features', 'reminders']);
    const defaults = await runCli(['concept', dir, 'lending', '--selected']);
    writeUiState(dir, { search: true, loans: true, reminders: true });
    const ticked = await runCli(['concept', dir, 'lending', '--selected']);
    writeUiState(dir, { search: true, loans: false, reminders: false });
    const cleared = await runCli(['concept', dir, 'lending', '--selected']);
    const unknown = await runCli(['concept', dir, 'nowhere']);
    const foreign = await runCli(['concept', dir, 'lending', '--features', 'search']);
    const badFlag = await runCli(['concept', dir, 'lending', '--everything']);
    return [
      { label: 'cli concept: lists id, status, feature count and name', ok: list.code === 0 && list.out === 'lending\tdraft\t2\tLending\ncore\taccepted\t4\tCore\n', detail: list.out },
      { label: 'cli concept: brief of all features', ok: whole.code === 0 && whole.out.includes('## Scope: 2 of 2 features selected') && whole.out.includes(LOANS_MARKER) },
      { label: 'cli concept: --features narrows the brief', ok: subset.code === 0 && subset.out.includes('## Scope: 1 of 2 features selected') && !subset.out.includes(LOANS_MARKER) },
      { label: 'cli concept: --selected without saved state uses defaults', ok: defaults.code === 0 && defaults.out.includes('## Scope: 1 of 2 features selected') && defaults.out.includes(LOANS_MARKER), detail: defaults.out },
      { label: 'cli concept: --selected honours ui/state.json', ok: ticked.out.includes('## Scope: 2 of 2 features selected') && cleared.out.includes('## Scope: 0 of 2 features selected'), detail: cleared.out },
      { label: 'cli concept: unknown concept exits with 1', ok: unknown.code === 1 && unknown.out.includes('nowhere') },
      { label: 'cli concept: feature outside the concept exits with 1', ok: foreign.code === 1 },
      { label: 'cli concept: unknown flag exits with 1', ok: badFlag.code === 1 },
    ];
  });

const checkCliEmpty = () =>
  withSample(async (dir): Promise<Check[]> => {
    const list = await runCli(['concept', dir]);
    return [{ label: 'cli concept: hint when there are no concepts', ok: list.code === 0 && list.out.includes('No concepts yet') }];
  }, Object.fromEntries(Object.entries(SAMPLE_FILES).filter(([file]) => !file.startsWith('concepts/'))));

type Reply = { status: number; body: { id?: string; text?: string; error?: string } };

const call = async (url: string, method: string, body?: unknown, headers: Record<string, string> = JSON_HEADERS): Promise<Reply> => {
  const response = await fetch(url, body == null ? { method } : { method, headers, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
};

const withApi = async <T>(dir: string, run: (base: string) => Promise<T>): Promise<T> => {
  const registryDir = mkdtempSync(join(tmpdir(), 'blueprint-concepts-registry-'));
  const registryPath = join(registryDir, 'registry.yaml');
  writeFileSync(registryPath, `projects:\n  - path: ${dir.replaceAll('\\', '/')}\n`, 'utf8');
  const host = { toolRoot: process.cwd(), registryPath, refreshWatchRoots: () => {} };
  const server = createServer((request, response) => void handleApiRequest(host, request, response));
  await new Promise<void>((resolve) => server.listen(0, LOCALHOST, resolve));
  const { port } = server.address() as AddressInfo;
  try {
    return await run(`http://${LOCALHOST}:${port}/api/projects`);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    rmSync(registryDir, { recursive: true, force: true });
  }
};

const checkApi = () =>
  withSample((dir) =>
    withApi(dir, async (base): Promise<Check[]> => {
      const concepts = `${base}/${PROJECT_ID}/concepts`;
      const created = await call(concepts, 'POST', { name: 'Split out', features: ['reminders'] });
      const plainText = await call(concepts, 'POST', { name: 'Plain', features: [] }, { 'content-type': 'text/plain' });
      const noFeatures = await call(concepts, 'POST', { name: 'No list' });
      const badFeature = await call(concepts, 'POST', { name: 'Ghosts', features: ['ghost'] });
      const noProject = await call(`${base}/nowhere/concepts`, 'POST', { name: 'X', features: [] });
      const patched = await call(`${concepts}/split-out`, 'PATCH', { status: 'done', group: 'Later' });
      const badStatus = await call(`${concepts}/split-out`, 'PATCH', { status: 'finished' });
      const missingPatch = await call(`${concepts}/nowhere`, 'PATCH', { name: 'X' });
      const brief = await call(`${concepts}/core/brief?features=search,ghost`, 'GET');
      const wholeBrief = await call(`${concepts}/core/brief`, 'GET');
      const missingBrief = await call(`${concepts}/nowhere/brief`, 'GET');
      const wrongMethod = await call(`${concepts}/core/brief`, 'DELETE');
      const split = loadProject(dir).concepts.find((concept) => concept.id === 'split-out');
      const removed = await call(`${concepts}/split-out`, 'DELETE');
      const removedAgain = await call(`${concepts}/split-out`, 'DELETE');
      return [
        { label: 'api: POST concepts gives 201 and the id', ok: created.status === 201 && created.body.id === 'split-out', detail: JSON.stringify(created) },
        { label: 'api: POST moved the feature between files', ok: featuresOf(dir, 'lending') === 'loans' && split?.features.join(',') === 'reminders' },
        { label: 'api: POST without JSON content type is a 415', ok: plainText.status === 415, detail: String(plainText.status) },
        { label: 'api: POST without features, with an unknown feature and unknown project', ok: noFeatures.status === 400 && badFeature.status === 400 && !!badFeature.body.error && noProject.status === 404, detail: `${noFeatures.status} ${badFeature.status} ${noProject.status}` },
        { label: 'api: PATCH concept gives 200 and writes the keys', ok: patched.status === 200 && patched.body.id === 'split-out' && split?.status === 'done' && split.group === 'Later', detail: JSON.stringify(split) },
        { label: 'api: PATCH with an unknown status is a 400, unknown concept a 404', ok: badStatus.status === 400 && missingPatch.status === 404, detail: `${badStatus.status} ${missingPatch.status}` },
        { label: 'api: GET brief narrows to the features of the concept', ok: brief.status === 200 && !!brief.body.text?.includes('## Scope: 1 of 4 features selected'), detail: JSON.stringify(brief.body).slice(0, 300) },
        { label: 'api: GET brief without features takes all', ok: wholeBrief.status === 200 && !!wholeBrief.body.text?.includes('## Scope: 4 of 4 features selected') },
        { label: 'api: GET brief of an unknown concept is a 404, other methods a 405', ok: missingBrief.status === 404 && wrongMethod.status === 405, detail: `${missingBrief.status} ${wrongMethod.status}` },
        { label: 'api: DELETE concept gives 200, then 404', ok: removed.status === 200 && removed.body.id === 'split-out' && removedAgain.status === 404 && !existsSync(join(dir, 'concepts', 'split-out.yaml')) },
      ];
    }),
  );

export const serverChecks = async (): Promise<Check[]> => [
  ...(await checkCreate()),
  ...(await checkCreateWithoutSwitches()),
  ...(await checkUpdate()),
  ...(await checkDelete()),
  ...(await checkCli()),
  ...(await checkCliEmpty()),
  ...(await checkApi()),
];
