import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Finding } from '@core/model';
import { checkProject } from '@core/views';
import { loadProject, readProjectFiles } from '@server/project-fs';
import { resolveRepos } from '@server/repos';
import { runCli } from '../index/run-cli';
import { type Check, PROJECT_FILES, REPO_ID, withProjectYaml, withSample, writeFiles } from './sample-project';

const ORDER_CODE = 'order-missing';

const codesOf = (findings: Finding[]) => findings.map((finding) => finding.code).filter((code) => code !== ORDER_CODE);

const lintCodes = (dir: string) => codesOf(checkProject(loadProject(dir)));

const checkDuplicateRepo = () =>
  withSample(({ project }): Check[] => {
    const codes = lintCodes(project);
    const duplicate = codes.filter((code) => code === 'repo-duplicate').length;
    return [{ label: 'duplicate repository id is one repo-duplicate error', ok: duplicate === 1, detail: codes.join(',') }];
  }, withProjectYaml([`  - { id: ${REPO_ID}, path: ../app }`, `  - { id: ${REPO_ID}, path: ../other }`, '  - { id: api }']));

const checkLocalOverride = () =>
  withSample(({ project }): Check[] => {
    const before = resolveRepos(loadProject(project)).repos[0];
    writeFiles(project, { 'repos.local.yaml': `${REPO_ID}: { path: ../app }\n` });
    const files = readProjectFiles(project);
    const after = resolveRepos(loadProject(project)).repos[0];
    return [
      { label: 'repos.local.yaml: without it the declared path is used', ok: before?.pathSource === 'project' && before.available === false, detail: JSON.stringify(before) },
      { label: 'repos.local.yaml overrides path', ok: after?.pathSource === 'local-file' && after.available === true, detail: JSON.stringify(after) },
      { label: 'repos.local.yaml is not a project source file', ok: !('repos.local.yaml' in files) },
    ];
  }, withProjectYaml([`  - { id: ${REPO_ID}, path: ../nowhere, branch: main }`]));

const checkEvidenceRepo = () =>
  withSample(({ project }): Check[] => {
    writeFiles(project, { 'entities/screen/ghost.md': '---\nid: ghost\nname: Ghost\nstate: built\nevidence:\n  - { repo: api, file: src/ghost.ts }\n---\n' });
    const codes = lintCodes(project);
    return [
      { label: 'evidence with an undeclared repo is evidence-repo-unknown (error)', ok: checkProject(loadProject(project)).some((finding) => finding.code === 'evidence-repo-unknown' && finding.level === 'error'), detail: codes.join(',') },
      { label: 'evidence with a declared repo has no finding', ok: !checkProject(loadProject(project)).some((finding) => finding.id === 'cart' && finding.code !== ORDER_CODE), detail: codes.join(',') },
    ];
  });

const checkPlannedBy = () =>
  withSample(({ project }): Check[] => {
    writeFiles(project, {
      'entities/screen/thanks.md': '---\nid: thanks\nname: Thanks\nstate: built\nplannedBy: checkout/after\nevidence:\n  - { file: src/receipt.ts }\n---\n',
      'entities/screen/promo.md': '---\nid: promo\nname: Promo\nplannedBy: checkout/nowhere\n---\n',
    });
    const findings = checkProject(loadProject(project));
    const of = (id: string) => codesOf(findings.filter((finding) => finding.id === id));
    return [
      { label: 'plannedBy with a stage of the concept is accepted', ok: of('thanks').length === 0, detail: of('thanks').join(',') },
      { label: 'plannedBy with an unknown stage is planned-by-unknown', ok: of('promo').includes('planned-by-unknown'), detail: of('promo').join(',') },
    ];
  });

const checkEvidenceFiles = () =>
  withSample(async ({ project, app }): Promise<Check[]> => {
    writeFiles(project, { 'entities/screen/later.md': '---\nid: later\nname: Later\nstate: built\nevidence:\n  - { file: src/later.ts }\n---\n' });
    const missing = await runCli(['check', project]);
    writeFileSync(join(app, 'src/later.ts'), 'export const later = true;\n', 'utf8');
    const present = await runCli(['check', project]);
    return [
      { label: 'check: evidence-file-missing for a file that is not in the checkout', ok: missing.out.includes('[evidence-file-missing]') && missing.out.includes('src/later.ts'), detail: missing.out },
      { label: 'check: evidence-file-missing disappears when the file exists', ok: !present.out.includes('[evidence-file-missing]') && present.code === 0, detail: present.out },
      { label: 'check: info line counts the checked evidence files', ok: present.out.includes('Evidence files: 2 checked, 0 missing'), detail: present.out },
    ];
  });

const checkSkippedRepo = () =>
  withSample(async ({ project }): Promise<Check[]> => {
    const result = await runCli(['check', project]);
    return [
      { label: 'check: a repository without a local path is summarized in one info line', ok: /Evidence files: 0 checked, 0 missing; 1 skipped in repositories without a local checkout \(web: 1\)/.test(result.out) && result.code === 0, detail: result.out },
    ];
  }, withProjectYaml([`  - { id: ${REPO_ID}, url: git@example.com:team/web.git }`]));

const checkWithoutRepos = () =>
  withSample(async ({ project }): Promise<Check[]> => {
    const cart = (PROJECT_FILES['entities/screen/cart.md'] ?? '').replace(`repo: ${REPO_ID}, `, '');
    writeFiles(project, { 'entities/screen/cart.md': cart });
    const result = await runCli(['check', project]);
    return [{ label: 'check: a project without repos prints no evidence line', ok: !result.out.includes('Evidence files:') && result.code === 0, detail: result.out }];
  }, withProjectYaml([]));

export const modelChecks = async (): Promise<Check[]> => [
  ...(await checkDuplicateRepo()),
  ...(await checkLocalOverride()),
  ...(await checkEvidenceRepo()),
  ...(await checkPlannedBy()),
  ...(await checkEvidenceFiles()),
  ...(await checkSkippedRepo()),
  ...(await checkWithoutRepos()),
];
