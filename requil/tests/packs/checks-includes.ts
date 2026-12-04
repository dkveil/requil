import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { checkProjectDir } from '@server/project-check';
import type { PackInstallInput } from '@core/model';
import { formatPackPlan } from '@core/packs';
import { loadPack, runPackInstall } from '@server/packs';
import { type Check, PACKS_ROOT, read, snapshot, withPacksRoot, withProject } from './pack-fixtures';

type ProjectRecord = { views?: string[]; packs?: { id: string; version: string }[] };

const install = (dir: string, input: PackInstallInput, packsRoot = PACKS_ROOT) => runPackInstall({ packsRoot, projectDir: dir, input, runtime: null });

const DOCS_VIEWS = ['milestones-board', 'milestones', 'notes', 'docs-map', 'decisions', 'decisions-board'];

const loopPack = (id: string, other: string) => ({
  'template.yaml': `schema: 1\nid: ${id}\ntype: pack\nname: ${id}\ndescription: Includes ${other}.\nversion: 0.1.0\nrequil: ">=0.1.0"\ntags: []\nlicense: MIT\ncontents: { kinds: [], cards: [], views: [], details: false, plugins: [], sample_entities: 0 }\nrequires: { kinds: [] }\nincludes: [${other}]\n`,
  'README.md': `# ${id}\n`,
});

const freshInstallChecks = () =>
  withProject(async (dir): Promise<Check[]> => {
    const result = await install(dir, { pack: 'docs', samples: true });
    const plan = result.response?.plan;
    const project = parse(read(dir, 'project.yaml')) as ProjectRecord;
    const errors = (result.response?.result?.findings ?? []).filter((finding) => finding.level !== 'info');
    const group = plan?.tabGroups[0];
    const lines = plan ? formatPackPlan(plan) : [];
    return [
      { label: 'docs: installs the included decision-log first-hand', ok: Boolean(plan?.ready) && plan?.includes.map((include) => `${include.id}:${include.installed}`).join() === 'decision-log:false', detail: JSON.stringify(plan?.includes) },
      { label: 'docs: records both packs in project.yaml', ok: project.packs?.map((pack) => pack.id).join() === 'decision-log,docs', detail: read(dir, 'project.yaml') },
      { label: 'docs: appends its views first, then the included ones', ok: JSON.stringify(project.views) === JSON.stringify(['elements', ...DOCS_VIEWS]), detail: JSON.stringify(project.views) },
      { label: 'docs: the plan reports the Docs tab group with every view', ok: plan?.tabGroups.length === 1 && group?.name === 'Docs' && group.views.join() === DOCS_VIEWS.join(), detail: JSON.stringify(plan?.tabGroups) },
      { label: 'docs: the written views keep tabGroup', ok: DOCS_VIEWS.every((view) => read(dir, `views/${view}.yaml`).includes('tabGroup: Docs')) },
      { label: 'docs: details.yaml has the layouts of decision, milestone and note', ok: Object.keys((parse(read(dir, 'details.yaml')) as { kinds: Record<string, unknown> }).kinds).sort().join() === 'decision,milestone,note' },
      { label: 'docs: check after install gives no findings', ok: Boolean(result.response) && !errors.length, detail: JSON.stringify(errors) },
      { label: 'docs: the printed plan names the include and the tab group', ok: lines.includes('includes: decision-log 0.2.0') && lines.some((line) => line.startsWith('tab groups: Docs: milestones-board')), detail: lines.join(' | ') },
    ];
  });

const installedIncludeChecks = () =>
  withProject(async (dir): Promise<Check[]> => {
    const first = await install(dir, { pack: 'decision-log' });
    const decisionKind = read(dir, 'kinds/decision.yaml');
    const result = await install(dir, { pack: 'docs', samples: true });
    const plan = result.response?.plan;
    const project = parse(read(dir, 'project.yaml')) as ProjectRecord;
    const errors = (result.response?.result?.findings ?? []).filter((finding) => finding.level === 'error');
    return [
      { label: 'docs after decision-log: the include is reported as installed and not a conflict', ok: first.error == null && Boolean(plan?.ready) && plan?.includes[0]?.installed === true && !plan.conflicts.length, detail: JSON.stringify(plan) },
      { label: 'docs after decision-log: decision files stay as they were', ok: read(dir, 'kinds/decision.yaml') === decisionKind && !plan?.files.includes('kinds/decision.yaml') },
      { label: 'docs after decision-log: one record per pack', ok: project.packs?.map((pack) => pack.id).join() === 'decision-log,docs', detail: JSON.stringify(project.packs) },
      { label: 'docs after decision-log without samples: the sample milestones report the missing decisions', ok: errors.some((finding) => finding.code === 'ref-missing'), detail: JSON.stringify(errors.map((finding) => finding.code)) },
    ];
  });

const conflictChecks = () =>
  withProject(
    async (dir): Promise<Check[]> => {
      const before = snapshot(dir);
      const refused = await install(dir, { pack: 'docs' });
      const unchanged = JSON.stringify(snapshot(dir)) === JSON.stringify(before);
      const skipped = await install(dir, { pack: 'docs', skipExisting: true });
      const plan = skipped.response?.plan;
      return [
        { label: 'docs into a project with its own notes view: a normal conflict', ok: refused.status === 409 && Boolean(refused.plan?.conflicts.some((item) => item.type === 'view' && item.id === 'notes')) && unchanged, detail: JSON.stringify(refused.plan?.conflicts) },
        { label: 'docs with skipExisting: the project view stays, the tab group lists only added views', ok: Boolean(plan?.ready) && !plan?.tabGroups[0]?.views.includes('notes') && read(dir, 'views/notes.yaml').includes('tabGroup: Team'), detail: JSON.stringify(plan?.tabGroups) },
      ];
    },
    { 'views/notes.yaml': 'id: notes\nname: Notes\ntype: list\ntabGroup: Team\nkinds: [element]\n' },
  );

const EMPTY_TARGET_FILES = {
  'entities/milestone/empty-targets.md': '---\nid: empty-targets\ntitle: Milestone with empty targets\nstatus: planned\nstage:\nfeatures: []\ndecisions: []\n---\n',
  'entities/milestone/_order.yaml': '- empty-targets\n',
  'entities/decision/empty-targets.md': '---\nid: empty-targets\ntitle: Decision with empty targets\nstatus: open\nconcept:\nsupersedes:\nfeatures: []\n---\n',
  'entities/decision/_order.yaml': '- empty-targets\n',
};

const emptyTargetChecks = () =>
  withProject(async (dir): Promise<Check[]> => {
    await install(dir, { pack: 'docs' });
    for (const [path, text] of Object.entries(EMPTY_TARGET_FILES)) {
      mkdirSync(join(dir, path, '..'), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    const checked = await checkProjectDir(dir, null);
    const errors = checked.findings.filter((finding) => finding.level === 'error');
    return [{ label: 'empty @stage, @concept and @feature fields in a project without switches or concepts: no errors', ok: !errors.length, detail: JSON.stringify(errors) }];
  });

const loopChecks = () =>
  withPacksRoot({ 'loop-a': loopPack('loop-a', 'loop-b'), 'loop-b': loopPack('loop-b', 'loop-a') }, async (root): Promise<Check[]> => {
    const loaded = loadPack(root, 'loop-a');
    const result = await withProject((dir) => install(dir, { pack: 'loop-a' }, root));
    return [{ label: 'includes: a loop of packs is not loaded', ok: loaded == null && result.status === 404, detail: JSON.stringify(result) }];
  });

const manifestChecks = (): Check[] => {
  const docs = loadPack(PACKS_ROOT, 'docs');
  return [{ label: 'docs: the manifest includes decision-log', ok: docs?.manifest.includes.join() === 'decision-log' && docs.source.includes?.[0]?.id === 'decision-log' }];
};

export const includeChecks = async (): Promise<Check[]> => [...manifestChecks(), ...(await freshInstallChecks()), ...(await installedIncludeChecks()), ...(await conflictChecks()), ...(await emptyTargetChecks()), ...(await loopChecks())];
