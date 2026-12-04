import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runCli } from '../index/run-cli';
import { type Check, FIRST_SUBJECT, LATER_SUBJECTS, PROJECT_FILES, REPO_ID, withSample, writeFiles } from './sample-project';

const withMapped = (hash: string) => ({
  'project.yaml': (PROJECT_FILES['project.yaml'] ?? '').replace('branch: main }', `branch: main, mapped: ${hash} }`),
});

const checkBriefSinceMapped = () =>
  withSample(async ({ project, commits }): Promise<Check[]> => {
    writeFiles(project, withMapped(commits[0] ?? ''));
    const { code, out } = await runCli(['map-brief', project, '--repo', REPO_ID]);
    const tip = commits[2] ?? '';
    return [
      { label: 'map-brief: exit code 0', ok: code === 0, detail: out },
      { label: 'map-brief: lists the commits since the mapped commit only', ok: LATER_SUBJECTS.every((subject) => out.includes(subject)) && !out.includes(FIRST_SUBJECT) && out.includes('### Commits (2)'), detail: out },
      { label: 'map-brief: lists the changed files with status', ok: out.includes('A\tsrc/pay-button.ts') && out.includes('A\tsrc/receipt.ts') && !out.includes('src/cart.ts\n'), detail: out },
      { label: 'map-brief: prints the tip hash to record as mapped', ok: out.includes(tip), detail: out },
      { label: 'map-brief: planned scope with stages and built marks', ok: out.includes('`checkout/payment`') && out.includes('[built] New action cart.pay') && out.includes('[planned] New screen Receipt'), detail: out },
      { label: 'map-brief: rules with the repository id', ok: out.includes('## Rules') && out.includes(`repo: ${REPO_ID}`) && out.includes('plannedBy'), detail: out },
    ];
  });

const checkBriefRecentAndSince = () =>
  withSample(async ({ project, commits }): Promise<Check[]> => {
    const recent = await runCli(['map-brief', project]);
    const since = await runCli(['map-brief', project, '--repo', REPO_ID, '--since', commits[1] ?? '']);
    const badSince = await runCli(['map-brief', project, '--since', 'no-such-rev']);
    return [
      { label: 'map-brief: without mapped shows the latest commits', ok: recent.code === 0 && recent.out.includes('### Commits (3)') && recent.out.includes(FIRST_SUBJECT), detail: recent.out },
      { label: 'map-brief: --since narrows the range', ok: since.code === 0 && since.out.includes('### Commits (1)') && since.out.includes(LATER_SUBJECTS[1] ?? ''), detail: since.out },
      { label: 'map-brief: --since with an unknown revision is exit code 1', ok: badSince.code === 1, detail: badSince.out },
    ];
  });

const checkBriefWithoutRepos = () =>
  withSample(async ({ project }): Promise<Check[]> => {
    writeFiles(project, { 'project.yaml': 'id: mapping-sample\nname: Mapping sample\n' });
    const { code, out } = await runCli(['map-brief', project]);
    return [{ label: 'map-brief: without repositories explains how to add one', ok: code === 0 && out.includes('None. Add the application repositories') && out.includes('repos.local.yaml'), detail: out }];
  });

const checkUnknownRepo = () =>
  withSample(async ({ project }): Promise<Check[]> => {
    const brief = await runCli(['map-brief', project, '--repo', 'ghost']);
    const hook = await runCli(['hook', project, '--repo', 'ghost']);
    const noRepo = await runCli(['hook', project]);
    return [
      { label: 'map-brief: unknown repository id is exit code 1', ok: brief.code === 1 && brief.out.includes(`Known: ${REPO_ID}`), detail: brief.out },
      { label: 'hook: unknown repository id is exit code 1', ok: hook.code === 1, detail: hook.out },
      { label: 'hook: missing --repo is exit code 1', ok: noRepo.code === 1, detail: noRepo.out },
    ];
  });

const checkHookFormats = () =>
  withSample(async ({ project }): Promise<Check[]> => {
    const skill = await runCli(['hook', project, '--repo', REPO_ID]);
    const agents = await runCli(['hook', project, '--repo', REPO_ID, '--format', 'agents']);
    const wrong = await runCli(['hook', project, '--repo', REPO_ID, '--format', 'yaml']);
    return [
      { label: 'hook skill: SKILL.md with frontmatter name requil-sync', ok: skill.code === 0 && skill.out.startsWith('---\nname: requil-sync\ndescription: "') && skill.out.includes('merged or pushed to main (the main branch)'), detail: skill.out },
      { label: 'hook skill: commands relative to the application repository', ok: skill.out.includes('map-brief ../project --repo web') && skill.out.includes('check ../project') && !skill.out.includes('<path to'), detail: skill.out },
      { label: 'hook skill: carries the procedure', ok: skill.out.includes('## Procedure') && skill.out.includes('plannedBy') && skill.out.includes('status: done'), detail: skill.out },
      { label: 'hook agents: an AGENTS.md section', ok: agents.code === 0 && agents.out.startsWith('## Requil map sync (`web`)') && agents.out.includes('### Procedure') && !agents.out.includes('name: requil-sync'), detail: agents.out },
      { label: 'hook: unknown format is exit code 1', ok: wrong.code === 1, detail: wrong.out },
    ];
  });

const checkHookPlaceholders = () =>
  withSample(async ({ project }): Promise<Check[]> => {
    writeFiles(project, { 'project.yaml': `id: mapping-sample\nname: Mapping sample\nrepos:\n  - { id: ${REPO_ID} }\n` });
    const { code, out } = await runCli(['hook', project, '--repo', REPO_ID]);
    return [{ label: 'hook: without a local checkout the paths are placeholders', ok: code === 0 && out.includes('<path to the Requil tool>') && out.includes('<path to the map project>'), detail: out }];
  });

const checkHookOut = () =>
  withSample(async ({ project, app }): Promise<Check[]> => {
    const target = join(app, '.claude', 'skills', 'requil-sync', 'SKILL.md');
    const first = await runCli(['hook', project, '--repo', REPO_ID, '--out', target]);
    const written = existsSync(target) ? readFileSync(target, 'utf8') : '';
    writeFileSync(target, 'local edits\n', 'utf8');
    const refused = await runCli(['hook', project, '--repo', REPO_ID, '--out', target]);
    const kept = readFileSync(target, 'utf8');
    const forced = await runCli(['hook', project, '--repo', REPO_ID, '--out', target, '--force']);
    return [
      { label: 'hook --out writes the file', ok: first.code === 0 && written.startsWith('---\nname: requil-sync'), detail: first.out },
      { label: 'hook --out refuses to overwrite without --force', ok: refused.code === 1 && kept === 'local edits\n', detail: refused.out },
      { label: 'hook --out --force overwrites', ok: forced.code === 0 && readFileSync(target, 'utf8') === written, detail: forced.out },
    ];
  });

const DESIGN_ADVICE = 'Figma MCP server';
const SCREEN_WITH_LINK = ['id: screen', 'name: Screen', 'idField: id', 'fields:', '  name: { type: string }', '  actions: { type: list, of: { type: string } }', '  figma: { type: url }', ''].join('\n');

const designOutputs = async (project: string) => ({
  brief: (await runCli(['map-brief', project, '--repo', REPO_ID])).out,
  skill: (await runCli(['hook', project, '--repo', REPO_ID])).out,
  agents: (await runCli(['hook', project, '--repo', REPO_ID, '--format', 'agents'])).out,
});

const checkDesignAdvice = () =>
  withSample(async ({ project }): Promise<Check[]> => {
    const without = await designOutputs(project);
    writeFiles(project, { 'kinds/screen.yaml': SCREEN_WITH_LINK });
    const withLink = await designOutputs(project);
    const advised = (text: string) => text.includes(DESIGN_ADVICE) && text.includes('`screen.figma`') &&text.includes('entity set') && text.includes('designs were not checked');
    return [
      { label: 'design links: the brief advises the design server for a project with a url field', ok: advised(withLink.brief) && withLink.brief.includes('## Design links'), detail: withLink.brief },
      { label: 'design links: both hook formats carry the advice', ok: advised(withLink.skill) && advised(withLink.agents) && withLink.agents.includes('### Design links'), detail: withLink.agents },
      { label: 'design links: no advice without a url field', ok: ![without.brief, without.skill, without.agents].some((text) => text.includes(DESIGN_ADVICE)), detail: without.brief },
    ];
  });

export const commandChecks = async (): Promise<Check[]> => [
  ...(await checkDesignAdvice()),
  ...(await checkBriefSinceMapped()),
  ...(await checkBriefRecentAndSince()),
  ...(await checkBriefWithoutRepos()),
  ...(await checkUnknownRepo()),
  ...(await checkHookFormats()),
  ...(await checkHookPlaceholders()),
  ...(await checkHookOut()),
];
