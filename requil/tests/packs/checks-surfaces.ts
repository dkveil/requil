import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { call, withApi } from '../concepts/api-harness';
import { runCli } from '../index/run-cli';
import { type Check, SHIPPED_PACKS, snapshot, withProject } from './pack-fixtures';

type PackReply = {
  status: number;
  body: { packs?: { id: string }[]; plan?: { ready: boolean; added: unknown[]; conflicts: unknown[] }; result?: { views: string[]; findings: unknown[] } | null; error?: string };
};

const callPacks = (url: string, method: string, body?: unknown) => call(url, method, body) as Promise<PackReply>;

const cliChecks = () =>
  withProject(async (dir): Promise<Check[]> => {
    const list = await runCli(['pack', 'list']);
    const show = await runCli(['pack', 'show', 'release-notes']);
    const showUnknown = await runCli(['pack', 'show', 'nowhere']);
    const before = snapshot(dir);
    const dry = await runCli(['pack', 'add', dir, 'decision-log', '--dry-run', '--samples']);
    const dryUnchanged = JSON.stringify(snapshot(dir)) === JSON.stringify(before);
    const add = await runCli(['pack', 'add', dir, 'decision-log', '--samples']);
    const again = await runCli(['pack', 'add', dir, 'decision-log']);
    const againDry = await runCli(['pack', 'add', dir, 'decision-log', '--dry-run']);
    const skip = await runCli(['pack', 'add', dir, 'decision-log', '--skip-existing']);
    const badFlag = await runCli(['pack', 'add', dir, 'decision-log', '--force']);
    const noAction = await runCli(['pack']);
    return [
      { label: 'CLI pack list: exit 0, one line per shipped pack', ok: list.code === 0 && SHIPPED_PACKS.every((id) => new RegExp(`^${id}\\t\\d+\\.\\d+\\.\\d+\\t`, 'm').test(list.out)), detail: list.out },
      { label: 'CLI pack show: manifest, README and files', ok: show.code === 0 && show.out.includes('# Release notes') && show.out.includes('plugins/release-timeline/rules.ts'), detail: show.out },
      { label: 'CLI pack show unknown: exit 1', ok: showUnknown.code === 1 },
      { label: 'CLI pack add --dry-run: exit 0, plan printed, nothing written', ok: dry.code === 0 && dry.out.includes('ready') && dry.out.includes('entities/decision/export-format.md') && dryUnchanged, detail: dry.out },
      { label: 'CLI pack add: exit 0 and the files exist', ok: add.code === 0 && existsSync(join(dir, 'kinds/decision.yaml')) && add.out.includes('Errors: 0'), detail: add.out },
      { label: 'CLI pack add of the same pack: exit 1 with the conflicts', ok: again.code === 1 && again.out.includes('conflicts: kinds decision'), detail: again.out },
      { label: 'CLI pack add --dry-run of a refused plan: exit 1', ok: againDry.code === 1 },
      { label: 'CLI pack add --skip-existing: exit 0', ok: skip.code === 0, detail: skip.out },
      { label: 'CLI pack: unknown flag and missing action exit 1', ok: badFlag.code === 1 && noAction.code === 1 },
    ];
  });

const apiChecks = () =>
  withProject((dir) =>
    withApi(dir, async (base): Promise<Check[]> => {
      const root = base.replace(/\/projects$/, '');
      const packsUrl = `${base}/pack-sample/packs`;
      const list = await callPacks(`${root}/packs`, 'GET');
      const dry = await callPacks(packsUrl, 'POST', { pack: 'release-notes', samples: true, dryRun: true });
      const dryWrote = existsSync(join(dir, 'views/releases.yaml'));
      const installed = await callPacks(packsUrl, 'POST', { pack: 'release-notes', samples: true });
      const again = await callPacks(packsUrl, 'POST', { pack: 'release-notes' });
      const unknown = await callPacks(packsUrl, 'POST', { pack: 'nowhere' });
      const invalid = await callPacks(packsUrl, 'POST', { samples: true });
      const wrongMethod = await callPacks(packsUrl, 'GET');
      const noProject = await callPacks(`${base}/nobody/packs`, 'POST', { pack: 'release-notes' });
      return [
        { label: 'API GET /api/packs lists the shipped packs', ok: list.status === 200 && (list.body.packs ?? []).map((pack) => pack.id).join(',') === SHIPPED_PACKS.join(','), detail: JSON.stringify(list.body) },
        { label: 'API POST dryRun: 200 with a ready plan, nothing written', ok: dry.status === 200 && dry.body.plan?.ready === true && dry.body.result === null && !dryWrote, detail: JSON.stringify(dry.body) },
        { label: 'API POST install: 200 with the result and the first view', ok: installed.status === 200 && installed.body.result?.views[0] === 'releases' && existsSync(join(dir, 'plugins/release-timeline/index.tsx')), detail: JSON.stringify(installed.body) },
        { label: 'API POST of an installed pack: 409 with the plan', ok: again.status === 409 && Boolean(again.body.error) && (again.body.plan?.conflicts.length ?? 0) > 0, detail: JSON.stringify(again.body) },
        { label: 'API POST unknown pack: 404; invalid body: 400; GET: 405; unknown project: 404', ok: unknown.status === 404 && invalid.status === 400 && wrongMethod.status === 405 && noProject.status === 404 },
      ];
    }),
  );

export const surfaceChecks = async (): Promise<Check[]> => [...(await cliChecks()), ...(await apiChecks())];
