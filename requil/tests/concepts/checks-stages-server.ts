import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createConcept, loadProject, updateConcept } from '@server/project-fs';
import { runCli } from '../index/run-cli';
import { call, withApi } from './api-harness';
import { type Check, PROJECT_ID, withSample } from './sample-project';
import { PLAN_COMMENT, SPRINT_COMMENT, STAGED_FILES } from './staged-sample';

const BASICS = { id: 'basics', name: 'First loans', features: ['search', 'loans'], summary: 'Search and loans come first.' };
const REMINDERS = { id: 'reminders', name: 'Reminders', features: ['reminders'] };

const libraryText = (dir: string) => readFileSync(join(dir, 'concepts', 'library.yaml'), 'utf8');

const stagesOf = (dir: string) =>
  (loadProject(dir).concepts.find((concept) => concept.id === 'library')?.stages ?? []).map((stage) => `${stage.id}:${stage.features.join('+')}`).join(',');

const checkStagePatch = () =>
  withSample((dir): Check[] => {
    const saved = updateConcept(dir, loadProject(dir), 'library', { stages: [BASICS, { id: 'later', name: 'Later', features: ['export'] }, REMINDERS] });
    const text = libraryText(dir);
    const afterSave = stagesOf(dir);
    const results = {
      duplicate: updateConcept(dir, loadProject(dir), 'library', { stages: [BASICS, { ...REMINDERS, id: 'basics' }] }),
      unsafe: updateConcept(dir, loadProject(dir), 'library', { stages: [{ ...BASICS, id: '../basics' }] }),
      foreign: updateConcept(dir, loadProject(dir), 'library', { stages: [{ ...BASICS, features: ['search', 'ghost'] }] }),
      twice: updateConcept(dir, loadProject(dir), 'library', { stages: [BASICS, { ...REMINDERS, features: ['loans'] }] }),
      unnamed: updateConcept(dir, loadProject(dir), 'library', { stages: [{ ...BASICS, name: ' ' }] }),
    };
    const rejected = Object.values(results).every((result) => result.error != null && result.status === 400);
    const unchanged = libraryText(dir) === text;
    updateConcept(dir, loadProject(dir), 'library', { stages: [] });
    const cleared = libraryText(dir);
    return [
      { label: 'stage patch: writes the stages in the given order', ok: saved.id === 'library' && afterSave === 'basics:search+loans,later:export,reminders:reminders' && text.includes('name: First loans'), detail: `${afterSave}\n${text}` },
      { label: 'stage patch: comments in the file and inside the stages survive', ok: text.startsWith(PLAN_COMMENT) && text.includes(SPRINT_COMMENT), detail: text },
      { label: 'stage patch: new stage lands in its place in the list', ok: text.indexOf('id: later') > text.indexOf('id: basics') && text.indexOf('id: later') < text.indexOf('id: reminders'), detail: text },
      { label: 'stage patch: repeated id, unsafe id, foreign feature, feature twice and empty name are 400', ok: rejected && unchanged, detail: JSON.stringify(results) },
      { label: 'stage patch: an empty list removes the stages key', ok: !cleared.includes('stages') && cleared.startsWith(PLAN_COMMENT), detail: cleared },
    ];
  }, STAGED_FILES);

const checkStageCleanup = () =>
  withSample((dir): Check[] => {
    updateConcept(dir, loadProject(dir), 'library', { features: ['search', 'loans', 'export', 'theme-light', 'theme-dark'] });
    const afterPatch = stagesOf(dir);
    createConcept(dir, loadProject(dir), { name: 'Borrowing', features: ['loans'] });
    const afterSplit = stagesOf(dir);
    return [
      { label: 'stage cleanup: a feature that leaves the concept leaves its stage', ok: afterPatch === 'basics:search+loans,reminders:', detail: afterPatch },
      { label: 'stage cleanup: a split moves features out of the stages too', ok: afterSplit === 'basics:search,reminders:', detail: `${afterSplit}\n${libraryText(dir)}` },
    ];
  }, STAGED_FILES);

const checkStageCli = () =>
  withSample(async (dir): Promise<Check[]> => {
    const list = await runCli(['concept', dir]);
    const stages = await runCli(['concept', dir, 'library', '--stages']);
    const brief = await runCli(['concept', dir, 'library', '--stage', 'reminders']);
    const unknown = await runCli(['concept', dir, 'library', '--stage', 'nowhere']);
    return [
      { label: 'cli concept: the listing counts the stages', ok: list.code === 0 && list.out === 'library\taccepted\t6\t2\tLibrary\n', detail: list.out },
      { label: 'cli concept: --stages prints address, feature count and name', ok: stages.code === 0 && stages.out === 'library/basics\t2\tBasics\nlibrary/reminders\t1\tReminders\n', detail: stages.out },
      { label: 'cli concept: --stage prints the brief of the stage', ok: brief.code === 0 && brief.out.includes('stage 2 of 2: Reminders (library/reminders)') && brief.out.includes('## Scope: 1 of 1 features selected'), detail: brief.out.slice(0, 300) },
      { label: 'cli concept: an unknown stage exits with 1', ok: unknown.code === 1 && unknown.out.includes('nowhere'), detail: unknown.out },
    ];
  }, STAGED_FILES);

const checkStageApi = () =>
  withSample((dir) =>
    withApi(dir, async (base): Promise<Check[]> => {
      const concept = `${base}/${PROJECT_ID}/concepts/library`;
      const patched = await call(concept, 'PATCH', { stages: [REMINDERS, BASICS] });
      const order = stagesOf(dir);
      const badPatch = await call(concept, 'PATCH', { stages: [{ id: 'x', name: 'X', features: ['ghost'] }] });
      const stageBrief = await call(`${concept}/brief?stage=basics`, 'GET');
      const narrowed = await call(`${concept}/brief?stage=basics&features=loans,reminders`, 'GET');
      const missing = await call(`${concept}/brief?stage=nowhere`, 'GET');
      return [
        { label: 'api: PATCH stages gives 200 and keeps the given order', ok: patched.status === 200 && order === 'reminders:reminders,basics:search+loans', detail: `${patched.status} ${order}` },
        { label: 'api: PATCH stages with a foreign feature is a 400', ok: badPatch.status === 400 && !!badPatch.body.error, detail: JSON.stringify(badPatch) },
        { label: 'api: GET brief with a stage covers that stage', ok: stageBrief.status === 200 && !!stageBrief.body.text?.includes('stage 2 of 2: First loans (library/basics)') && !!stageBrief.body.text?.includes('## Scope: 2 of 2 features selected'), detail: stageBrief.body.text?.slice(0, 300) },
        { label: 'api: GET brief with a stage and features takes the intersection', ok: narrowed.status === 200 && !!narrowed.body.text?.includes('## Scope: 1 of 2 features selected'), detail: narrowed.body.text?.slice(0, 300) },
        { label: 'api: GET brief with an unknown stage is a 404', ok: missing.status === 404, detail: String(missing.status) },
      ];
    }),
  STAGED_FILES);

export const stageServerChecks = async (): Promise<Check[]> => [
  ...(await checkStagePatch()),
  ...(await checkStageCleanup()),
  ...(await checkStageCli()),
  ...(await checkStageApi()),
];
