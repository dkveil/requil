import { buildBundle } from '@core/bundle';
import { buildConceptBrief, checkConcepts, findStage, loadConcepts, maskSwitchState } from '@core/concepts';
import { createSwitchEngine } from '@core/switches';
import { checkProject } from '@core/views';
import { loadProject, readProjectFiles } from '@server/project-fs';
import { LOANS_MARKER, REMINDERS_MARKER, type Check, withSample } from './sample-project';
import { STAGED_FILES, stagedFiles } from './staged-sample';

const ALL_ON = { search: true, loans: true, reminders: true, export: true, digest: true, 'theme-light': true, 'theme-dark': false };

const stageFindings = (stages: string[]) => checkConcepts(buildBundle(stagedFiles(stages), ''));

const hasOnly = (findings: { code: string; level: string }[], code: string, level: string) =>
  findings.length === 1 && findings[0]?.code === code && findings[0]?.level === level;

const checkStageLoading = (): Check[] => {
  const loaded = loadConcepts(STAGED_FILES);
  const stages = loaded.concepts[0]?.stages ?? [];
  const findings = checkProject(buildBundle(STAGED_FILES, ''));
  return [
    {
      label: 'stages: loader keeps stages in file order with names, features and summary',
      ok: stages.map((stage) => `${stage.id}:${stage.features.join('+')}`).join(',') === 'basics:search+loans,reminders:reminders' && stages[0]?.summary === 'Search and loans come first.',
      detail: JSON.stringify(stages),
    },
    { label: 'stages: a valid plan with unplanned features has no findings', ok: !findings.length, detail: JSON.stringify(findings) },
    { label: 'stages: a stage without a name is concept-invalid', ok: loadConcepts({ 'concepts/x.yaml': 'id: x\nname: X\nstages:\n  - id: one\n' }).findings.some((finding) => finding.code === 'concept-invalid') },
  ];
};

const checkStageFindings = (): Check[] => {
  const duplicate = stageFindings(['stages:', '  - { id: one, name: One, features: [search] }', '  - { id: one, name: Again, features: [loans] }']);
  const foreign = stageFindings(['stages:', '  - { id: one, name: One, features: [search, ghost] }']);
  const twice = stageFindings(['stages:', '  - { id: one, name: One, features: [search] }', '  - { id: two, name: Two, features: [search, loans] }']);
  const order = stageFindings(['stages:', '  - { id: one, name: One, features: [search, reminders] }', '  - { id: two, name: Two, features: [loans] }']);
  const unplanned = stageFindings(['stages:', '  - { id: one, name: One, features: [loans] }']);
  const invalid = stageFindings(['stages:', '  - { id: "../one", name: One, features: [search] }']);
  return [
    { label: 'stages: a repeated stage id is an error', ok: hasOnly(duplicate, 'concept-stage-duplicate', 'error'), detail: JSON.stringify(duplicate) },
    { label: 'stages: a feature outside the concept is an error', ok: hasOnly(foreign, 'concept-stage-feature-foreign', 'error'), detail: JSON.stringify(foreign) },
    { label: 'stages: a feature in two stages is an error', ok: hasOnly(twice, 'concept-stage-feature-twice', 'error'), detail: JSON.stringify(twice) },
    { label: 'stages: a dependency in a later stage is concept-stage-order', ok: hasOnly(order, 'concept-stage-order', 'error') && !!order[0]?.message.includes('library/one') && !!order[0]?.message.includes('library/two'), detail: JSON.stringify(order) },
    { label: 'stages: a dependency in no stage is a warning', ok: hasOnly(unplanned, 'concept-stage-unplanned-dependency', 'warning'), detail: JSON.stringify(unplanned) },
    { label: 'stages: a stage id that is not path safe is an error', ok: hasOnly(invalid, 'concept-stage-id-invalid', 'error'), detail: JSON.stringify(invalid) },
  ];
};

const checkStageMask = (): Check[] => {
  const bundle = buildBundle(STAGED_FILES, '');
  const engine = createSwitchEngine(bundle);
  const state = engine.restore({ switches: ALL_ON });
  const first = maskSwitchState(engine, state, bundle.concepts, [], { library: 'basics' });
  const second = maskSwitchState(engine, state, bundle.concepts, [], { library: 'reminders' });
  const unknown = maskSwitchState(engine, state, bundle.concepts, [], { library: 'nowhere' });
  const plain = maskSwitchState(engine, state, bundle.concepts, []);
  const hidden = maskSwitchState(engine, state, bundle.concepts, ['library'], { library: 'reminders' });
  const values = JSON.stringify(first.values);
  return [
    { label: 'stage mask: features of the chosen and earlier stages stay on', ok: !!first.values.search && !!first.values.loans && !!second.values.reminders, detail: values },
    { label: 'stage mask: later stages and unplanned features are off', ok: !first.values.reminders && !first.values.export && !second.values.export, detail: values },
    { label: 'stage mask: the requires cascade reaches features outside the concept', ok: !first.values.digest && !!second.values.digest, detail: values },
    { label: 'stage mask: choice options are left alone', ok: first.values['theme-light'] === true && first.values['theme-dark'] === false, detail: values },
    { label: 'stage mask: saved ticks unchanged, unknown stage and no choice give the same object', ok: state.values.reminders === true && unknown === state && plain === state },
    { label: 'stage mask: a hidden concept stays fully hidden', ok: !hidden.values.search && !hidden.values.reminders, detail: JSON.stringify(hidden.values) },
  ];
};

const checkStageBrief = () =>
  withSample((dir): Check[] => {
    const bundle = loadProject(dir);
    const files = readProjectFiles(dir);
    const concept = bundle.concepts.find((candidate) => candidate.id === 'library');
    const stage = concept ? findStage(concept, 'reminders') : null;
    const basics = concept ? findStage(concept, 'basics') : null;
    if (!concept || !stage || !basics) return [{ label: 'stage brief: staged sample loads', ok: false }];
    const brief = buildConceptBrief({ bundle, files, concept, stage, featureIds: concept.features });
    const narrowed = buildConceptBrief({ bundle, files, concept, stage: basics, featureIds: ['loans'] });
    const whole = buildConceptBrief({ bundle, files, concept, featureIds: concept.features });
    const plan = '1. Basics (`library/basics`): Search, Loans\n2. Reminders (`library/reminders`) (this brief): Reminders\n- Not planned: Export, Light theme, Dark theme';
    return [
      { label: 'stage brief: heading names the stage and its address', ok: brief.startsWith('# Concept: Library (library), stage 2 of 2: Reminders (library/reminders)\n'), detail: brief.slice(0, 200) },
      { label: 'stage brief: covers only the features of the stage', ok: brief.includes('## Scope: 1 of 1 features selected') && brief.includes(REMINDERS_MARKER) && !brief.includes(LOANS_MARKER), detail: brief },
      { label: 'stage brief: lists the whole plan with the current stage marked', ok: brief.includes(`## Plan: 2 stages in order of work\n\n${plan}`), detail: brief },
      { label: 'stage brief: features narrow the stage and the stage summary is shown', ok: narrowed.includes('## Scope: 1 of 2 features selected') && narrowed.includes('## Not selected (1)\n\n- Search') && narrowed.includes('Stage: Search and loans come first.'), detail: narrowed },
      { label: 'stage brief: a concept with stages gets the plan without a marker', ok: whole.includes('## Plan: 2 stages') && !whole.includes('(this brief)') && whole.startsWith('# Concept: Library (library)\n'), detail: whole.slice(0, 600) },
    ];
  }, STAGED_FILES);

export const stageCoreChecks = async (): Promise<Check[]> => [...checkStageLoading(), ...checkStageFindings(), ...checkStageMask(), ...(await checkStageBrief())];
