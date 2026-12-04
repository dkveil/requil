import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { PackInstallInput } from '@core/model';
import { runPackInstall } from '@server/packs';
import {
  type Check,
  keyOrder,
  type ModuleRuntime,
  NEEDY_PACK,
  PACKS_ROOT,
  PROJECT_COMMENT,
  read,
  SHIPPED_PACKS,
  snapshot,
  VIEWS_COMMENT,
  withPacksRoot,
  withProject,
} from './pack-fixtures';

const install = (dir: string, input: PackInstallInput, runtime: ModuleRuntime | null = null, packsRoot = PACKS_ROOT) =>
  runPackInstall({ packsRoot, projectDir: dir, input, runtime });

const errorsOf = (findings: { level: string; code: string; message: string }[]) =>
  findings.filter((finding) => finding.level === 'error').map((finding) => `${finding.code}: ${finding.message}`);

const shippedPackChecks = (id: string, runtime: ModuleRuntime | null) =>
  withProject(async (dir): Promise<Check[]> => {
    const dry = await install(dir, { pack: id, samples: true, dryRun: true });
    const plan = dry.response?.plan;
    const result = await install(dir, { pack: id, samples: true }, runtime);
    const installed = result.response?.result;
    const missingFiles = (plan?.files ?? []).filter((file) => !existsSync(join(dir, file)));
    const errors = errorsOf(installed?.findings ?? []);
    return [
      { label: `${id}: dry run gives a ready plan with files`, ok: Boolean(plan?.ready && plan.files.length && plan.files.includes('project.yaml')), detail: JSON.stringify(plan) },
      { label: `${id}: install writes every planned file`, ok: Boolean(installed) && !missingFiles.length, detail: `${result.error ?? ''} missing: ${missingFiles.join(', ')}` },
      { label: `${id}: check after install gives 0 errors`, ok: Boolean(installed) && !errors.length, detail: errors.join('; ') },
      { label: `${id}: the index is refreshed`, ok: read(dir, 'INDEX.md').includes(plan?.added.find((item) => item.type === 'kind')?.id ?? '?') },
    ];
  });

const checkMissingKinds = () =>
  withPacksRoot({ needy: NEEDY_PACK }, (root) =>
    withProject(async (dir): Promise<Check[]> => {
      const before = snapshot(dir);
      const dry = await install(dir, { pack: 'needy', dryRun: true }, null, root);
      const real = await install(dir, { pack: 'needy' }, null, root);
      const forced = await install(dir, { pack: 'needy', skipExisting: true }, null, root);
      const unchanged = JSON.stringify(snapshot(dir)) === JSON.stringify(before);
      return [
        { label: 'required kind: the dry run lists the missing kind and refuses', ok: dry.response?.plan.ready === false && dry.response.plan.missing.join(',') === 'screen', detail: JSON.stringify(dry.response?.plan) },
        { label: 'required kind: install is refused with a 409 naming the kind', ok: real.error != null && real.status === 409 && real.error.includes('screen'), detail: JSON.stringify(real) },
        { label: 'required kind: skipExisting does not override it', ok: forced.error != null },
        { label: 'required kind: nothing is written', ok: unchanged },
      ];
    }),
  );

const checkConflicts = () =>
  withProject(async (dir): Promise<Check[]> => {
    await install(dir, { pack: 'decision-log', samples: true });
    const before = snapshot(dir);
    const again = await install(dir, { pack: 'decision-log' });
    const unchanged = JSON.stringify(snapshot(dir)) === JSON.stringify(before);
    const conflicts = again.error != null ? (again.plan?.conflicts ?? []).map((item) => `${item.type}:${item.id}`).sort().join(',') : '';
    const skipped = await install(dir, { pack: 'decision-log', skipExisting: true });
    const packs = parse(read(dir, 'project.yaml')).packs as unknown[];
    return [
      { label: 'conflict: a second install is refused with every conflict listed', ok: again.error != null && again.status === 409 && conflicts === 'kind:decision,pack:decision-log,view:decisions,view:decisions-board', detail: conflicts },
      { label: 'conflict: a refused install writes nothing', ok: unchanged },
      { label: 'conflict: skipExisting reinstalls without duplicating the pack record', ok: skipped.error == null && packs.length === 1 && skipped.response?.plan.skipped.length === 4, detail: JSON.stringify(packs) },
    ];
  });

const CUSTOM_DECISION_KIND = 'id: decision\nname: Choice\nidField: id\nfields:\n  name: { type: string, required: true }\n';

const checkSkipExisting = () =>
  withProject(
    async (dir): Promise<Check[]> => {
      const refused = await install(dir, { pack: 'decision-log' });
      const result = await install(dir, { pack: 'decision-log', skipExisting: true, samples: true });
      const plan = result.response?.plan;
      return [
        { label: 'skipExisting: without it an existing kind refuses the install', ok: refused.error != null && refused.plan?.conflicts.some((item) => item.type === 'kind') === true },
        { label: 'skipExisting: the existing kind file stays as it was', ok: read(dir, 'kinds/decision.yaml') === CUSTOM_DECISION_KIND },
        { label: 'skipExisting: the rest is added and the skipped items are reported', ok: existsSync(join(dir, 'views/decisions.yaml')) && plan?.skipped.some((item) => item.type === 'kind' && item.id === 'decision') === true, detail: JSON.stringify(plan) },
        { label: 'skipExisting: samples and details of a skipped kind are not written', ok: !existsSync(join(dir, 'entities/decision')) && !existsSync(join(dir, 'details.yaml')) },
      ];
    },
    { 'kinds/decision.yaml': CUSTOM_DECISION_KIND },
  );

const checkSamples = () =>
  withProject(async (dir): Promise<Check[]> => {
    await install(dir, { pack: 'data-model' });
    const without = existsSync(join(dir, 'entities/table'));
    await install(dir, { pack: 'user-flows', samples: true });
    return [
      { label: 'samples off: no entity files', ok: !without },
      { label: 'samples on: entity files and their order', ok: existsSync(join(dir, 'entities/step/checkout.md')) && existsSync(join(dir, 'entities/step/_order.yaml')) },
    ];
  });

const DETAILS_COMMENT = '# panel texts of this project';
const EXISTING_DETAILS = `${DETAILS_COMMENT}\nscalarsTitle: Facts\nkinds:\n  element: { title: "{name}" }\n`;

const checkProjectFiles = () =>
  withProject(
    async (dir): Promise<Check[]> => {
      await install(dir, { pack: 'decision-log' });
      await install(dir, { pack: 'release-notes' });
      const text = read(dir, 'project.yaml');
      const project = parse(text) as { views: string[]; plugins: string[]; packs: { id: string; version: string }[] };
      const details = read(dir, 'details.yaml');
      return [
        { label: 'project.yaml: comments survive', ok: text.startsWith(PROJECT_COMMENT) && text.includes(VIEWS_COMMENT), detail: text },
        { label: 'project.yaml: key order survives, new keys at the end', ok: keyOrder(text) === 'id,name,views,description,packs,plugins', detail: keyOrder(text) },
        { label: 'project.yaml: views appended in order', ok: project.views.join(',') === 'elements,decisions,decisions-board,releases', detail: project.views.join(',') },
        { label: 'project.yaml: plugin listed', ok: project.plugins.join(',') === 'plugins/release-timeline' },
        { label: 'project.yaml: packs record with id and version', ok: JSON.stringify(project.packs) === JSON.stringify([{ id: 'decision-log', version: '0.2.0' }, { id: 'release-notes', version: '0.1.0' }]), detail: JSON.stringify(project.packs) },
        { label: 'details.yaml: existing comment, keys and layouts stay, the pack layout is added', ok: details.startsWith(DETAILS_COMMENT) && details.includes('scalarsTitle: Facts') && details.includes('element:') && details.includes('decision:'), detail: details },
      ];
    },
    { 'details.yaml': EXISTING_DETAILS },
  );

const checkDryRun = () =>
  withProject(async (dir): Promise<Check[]> => {
    const before = snapshot(dir);
    const result = await install(dir, { pack: 'release-notes', samples: true, dryRun: true });
    return [
      { label: 'dry run: returns the plan without a result', ok: result.response?.plan.ready === true && result.response.result == null },
      { label: 'dry run: writes nothing', ok: JSON.stringify(snapshot(dir)) === JSON.stringify(before) },
    ];
  });

const checkPluginRule = (runtime: ModuleRuntime | null) =>
  withProject(async (dir): Promise<Check[]> => {
    if (!runtime) return [{ label: 'plugin rule: no module runtime', ok: false }];
    await install(dir, { pack: 'release-notes', samples: true });
    writeFileSync(join(dir, 'entities/release/undated.md'), '---\nid: undated\nname: Undated release\nsummary: A release still without a day.\n---\n');
    const again = await install(dir, { pack: 'release-notes', skipExisting: true }, runtime);
    const codes = (again.response?.result?.findings ?? []).map((finding) => finding.code);
    return [{ label: 'plugin rule from the pack runs after install: release-date-missing', ok: codes.includes('release-date-missing'), detail: codes.join(',') }];
  });

const checkUnknownPack = () =>
  withProject(async (dir): Promise<Check[]> => {
    const unknown = await install(dir, { pack: 'nowhere' });
    const traversal = await install(dir, { pack: '../projects' });
    return [{ label: 'unknown or invalid pack id is a 404', ok: unknown.error != null && unknown.status === 404 && traversal.error != null && traversal.status === 404 }];
  });

export const installChecks = async (runtime: ModuleRuntime | null): Promise<Check[]> => {
  const checks: Check[] = [];
  for (const id of SHIPPED_PACKS) checks.push(...(await shippedPackChecks(id, runtime)));
  checks.push(...(await checkMissingKinds()));
  checks.push(...(await checkConflicts()));
  checks.push(...(await checkSkipExisting()));
  checks.push(...(await checkSamples()));
  checks.push(...(await checkProjectFiles()));
  checks.push(...(await checkDryRun()));
  checks.push(...(await checkPluginRule(runtime)));
  checks.push(...(await checkUnknownPack()));
  return checks;
};
