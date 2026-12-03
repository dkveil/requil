import { appendFileSync, existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { isEntityId } from '@core/bundle';
import { createSwitchEngine } from '@core/switches';
import { checkProject } from '@core/views';
import { runCheck } from '@cli/commands/check';
import { createEntity, loadProject, replaceEntities } from '@server/project-fs';
import { checkPatchSample } from '../roundtrip/patch-sample';
import { runCli } from '../index/run-cli';
import { CYCLE_FILES, writeSampleProject } from './sample-project';
import type { CliRuntime } from '@cli/cli-runtime.types';
import { checkImporterRefs } from './importer-check';
import { checkTemplateLabels } from './template-label-check';
import { checkTypedRefs } from './typed-refs-check';

type Check = { label: string; ok: boolean; detail?: string };

const TRAVERSAL_ID = '../../x';
const FOREIGN_ORIGIN = 'http://evil.example';
const WATCH_TIMEOUT_MS = 5000;
const INDEX_TIMEOUT_MS = 10000;
const REFRESH_PROJECT = 'product-model';
const REFRESH_ENTITY = { kind: 'module', id: 'klienci' };
const REFRESH_NOTE = ['', 'Note appended by the index refresh test.', ''].join('\n');
const WATCH_POLL_MS = 100;

const withProject = async <T>(files: Record<string, string>, run: (dir: string) => T | Promise<T>): Promise<T> => {
  const dir = writeSampleProject(files);
  try {
    return await run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const checkRequiresCycle = () =>
  withProject(CYCLE_FILES, (dir): Check[] => {
    const bundle = loadProject(dir);
    const engine = createSwitchEngine(bundle);
    const state = engine.restore({ switches: { a: false, b: false, c: false, d: false } });
    const on = engine.set(state, 'a', true);
    const off = engine.set(on, 'b', false);
    const findings = checkProject(bundle).filter((finding) => finding.code === 'requires-cycle');
    return [
      { label: 'requires cycle: enabling terminates and enables the whole cycle', ok: !!(on.values.a && on.values.b && on.values.c) && !on.values.d },
      { label: 'requires cycle: disabling disables the dependents', ok: !off.values.a && !off.values.b && !off.values.c && !off.values.d },
      { label: 'requires cycle: lint reports one requires-cycle error', ok: findings.length === 1 && findings[0]?.level === 'error', detail: JSON.stringify(findings) },
    ];
  });

const checkBrokenSwitches = () =>
  withProject({ ...CYCLE_FILES, 'switches.yaml': 'kind: toggle\noverlays: 5\n' }, async (dir): Promise<Check[]> => {
    const findings = checkProject(loadProject(dir)).filter((finding) => finding.code === 'switches-config');
    const exitCode = await runCheck({ positional: [dir], flags: { 'no-write': true } }, null);
    return [
      { label: 'broken switches.yaml: switches-config error', ok: findings.some((finding) => finding.level === 'error') },
      { label: 'broken switches.yaml: check ends with code 1', ok: exitCode === 1, detail: String(exitCode) },
    ];
  });

const listTree = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listTree(join(dir, entry.name)).map((name) => `${entry.name}/${name}`) : [entry.name],
  );

const checkIdValidation = () => {
  const root = mkdtempSync(join(tmpdir(), 'blueprint-ids-'));
  const dir = join(root, 'a', 'b', 'project');
  try {
    writeSampleProject(CYCLE_FILES, dir);
    const before = listTree(root).join('|');
    let createError = '';
    try {
      createEntity(dir, 'toggle', TRAVERSAL_ID, { name: 'X' });
    } catch (error) {
      createError = error instanceof Error ? error.message : String(error);
    }
    const bundle = loadProject(dir);
    const result = replaceEntities({
      dir,
      kinds: bundle.kinds,
      kindIds: ['toggle'],
      entities: [{ kind: 'toggle', id: TRAVERSAL_ID, data: { id: TRAVERSAL_ID, name: 'X' } }],
      orders: {},
    });
    const after = listTree(root).join('|');
    return [
      { label: 'id: the pattern rejects a leading dot', ok: !isEntityId('.hidden') && !isEntityId('..') && isEntityId('a.b') },
      { label: 'id: createEntity rejects ../../x', ok: createError.startsWith('id-invalid'), detail: createError },
      { label: 'id: replaceEntities returns id-invalid', ok: result.findings.some((finding) => finding.code === 'id-invalid') },
      { label: 'id: nothing was written', ok: before === after && !existsSync(join(root, 'x.md')) && !existsSync(join(root, 'a', 'x.md')) },
    ];
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

const checkUnset = (): Check[] => {
  const { problems } = checkPatchSample();
  return [{ label: 'unset of a field with a section removes the value from the frontmatter', ok: !problems.length, detail: problems.join('; ') }];
};

const putState = (url: string, headers: Record<string, string>) =>
  fetch(`${url}/api/projects/product-model/ui/state`, { method: 'PUT', headers, body: JSON.stringify({ switches: {} }) });

const isClientError = (status: number) => status >= 400 && status < 500;

const waitFor = async (probe: () => Promise<boolean>, timeoutMs = WATCH_TIMEOUT_MS) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await probe()) return true;
    await new Promise((resolve) => setTimeout(resolve, WATCH_POLL_MS));
  }
  return false;
};

const fsUrl = (url: string, file: string) => `${url}/@fs/${file.replaceAll('\\', '/').replace(/^\/+/, '')}`;

const checkServer = async (registry: string, url: string): Promise<Check[]> => {
  const plain = await putState(url, { 'content-type': 'text/plain' });
  const foreign = await putState(url, { 'content-type': 'application/json', origin: FOREIGN_ORIGIN });
  const own = await putState(url, { 'content-type': 'application/json', origin: url });
  const outside = writeSampleProject({ 'project.yaml': 'id: outside\nname: Outside the registry directory\n' });
  try {
    const projectFile = join(outside, 'project.yaml');
    const deniedBefore = (await fetch(fsUrl(url, projectFile))).status;
    appendFileSync(registry, `  - path: ${outside.replaceAll('\\', '/')}\n`, 'utf8');
    const allowed = await waitFor(async () => (await fetch(fsUrl(url, projectFile))).status === 200);
    return [
      { label: 'API: text/plain gives 4xx', ok: isClientError(plain.status), detail: String(plain.status) },
      { label: 'API: a foreign Origin gives 4xx', ok: isClientError(foreign.status), detail: String(foreign.status) },
      { label: 'API: own Origin with JSON passes', ok: own.status === 200, detail: String(own.status) },
      { label: 'fs.allow: a project added after start is served without a restart', ok: deniedBefore !== 200 && allowed, detail: String(deniedBefore) },
    ];
  } finally {
    rmSync(outside, { recursive: true, force: true });
  }
};

const isIndexFresh = async (dir: string) => (await runCli(['index', dir, '--verify'])).code === 0;

const checkIndexRefresh = async (registry: string, url: string): Promise<Check[]> => {
  const dir = join(dirname(registry), REFRESH_PROJECT);
  const { kind, id } = REFRESH_ENTITY;
  await runCli(['index', dir]);
  const freshBefore = await isIndexFresh(dir);
  appendFileSync(join(dir, 'entities', kind, `${id}.md`), REFRESH_NOTE, 'utf8');
  const afterFileChange = await waitFor(() => isIndexFresh(dir), INDEX_TIMEOUT_MS);
  const patch = await fetch(`${url}/api/projects/${REFRESH_PROJECT}/entities/${kind}/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', origin: url },
    body: JSON.stringify({ set: { summary: 'Summary changed by the index refresh test.' } }),
  });
  const staleAfterPatch = !(await isIndexFresh(dir));
  const afterPatch = await waitFor(() => isIndexFresh(dir), INDEX_TIMEOUT_MS);
  return [
    { label: 'server: a change of an entity file refreshes the index (index --verify = 0)', ok: freshBefore && afterFileChange },
    { label: 'server: an edit from the UI refreshes the index', ok: patch.status === 200 && staleAfterPatch && afterPatch, detail: `${patch.status} ${staleAfterPatch} ${afterPatch}` },
  ];
};

export const main = async ([registry, url]: string[], runtime: CliRuntime | null = null) => {
  if (!registry || !url) throw new Error('Usage: core-test <registry.yaml> <server url>');
  const checks = [
    ...(await checkRequiresCycle()),
    ...(await checkBrokenSwitches()),
    ...checkIdValidation(),
    ...checkUnset(),
    ...checkTypedRefs(),
    ...checkTemplateLabels(),
    ...(await checkImporterRefs(runtime)),
    ...(await checkServer(registry, url)),
    ...(await checkIndexRefresh(registry, url)),
  ];
  for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
  const failed = checks.filter((check) => !check.ok).length;
  console.log(`RESULT: ${checks.length - failed}/${checks.length}`);
  return failed ? 1 : 0;
};
