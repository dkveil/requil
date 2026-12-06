import { buildBundle } from '@core/bundle';
import { builtStateOf, findStage } from '@core/concepts';
import { parseAssignmentValue } from '@core/data';
import { buildBuiltPrompt } from '@core/mapping';
import { projectPlanCounts, stageAreas, projectPlanNodes } from '@core/views';
import { builtFiles } from './built-sample';
import type { Check } from './sample-project';
import { SAMPLE_FILES } from './sample-project';

const lines = (...parts: string[]) => `${parts.join('\n')}\n`;

const checkBuiltState = (): Check[] => {
  const staged = builtStateOf(buildBundle(builtFiles(), ''));
  const plain = builtStateOf(buildBundle(SAMPLE_FILES, ''));
  const nested = builtStateOf(buildBundle({ ...SAMPLE_FILES, 'entities/table/book.md': lines('---', 'id: book', 'name: Book', 'columns: [title]', 'notes:', '  - { text: Due, state: planned }', '---') }, ''));
  const unbuilt = builtStateOf(buildBundle(builtFiles({ 'entities/step/cart.md': lines('---', 'id: cart', 'name: Cart', '---') }), ''));
  return [
    { label: 'built state: stages make a project track built state, built entities are counted', ok: staged.tracks && staged.built === 1, detail: JSON.stringify(staged) },
    { label: 'built state: a project without stages and states does not track', ok: !plain.tracks && plain.built === 0, detail: JSON.stringify(plain) },
    { label: 'built state: a nested item with state makes a project track', ok: nested.tracks && nested.built === 0, detail: JSON.stringify(nested) },
    { label: 'built state: nothing built yet still tracks with a count of 0', ok: unbuilt.tracks && unbuilt.built === 0, detail: JSON.stringify(unbuilt) },
  ];
};

const checkCounts = (): Check[] => {
  const bundle = buildBundle(builtFiles(), '');
  const [library] = projectPlanCounts(bundle);
  const basics = library?.stages.find((stage) => stage.stageId === 'basics');
  const unstaged = library?.stages.find((stage) => stage.stageId === null);
  const areas = stageAreas(projectPlanNodes(bundle), 'library', 'basics').map((area) => `${area.entity.id}:${area.steps}:${area.built}`);
  return [
    { label: 'plan counts: the steps of a stage across the tree views with the built ones', ok: basics?.nodes === 5 && basics.built === 1, detail: JSON.stringify(library) },
    { label: 'plan counts: steps in the concept with no stage', ok: unstaged?.nodes === 1, detail: JSON.stringify(unstaged) },
    { label: 'stage areas: grouped by the area start with steps and built', ok: areas.join(',') === 'shop:4:1,audit:1:0', detail: areas.join(',') },
  ];
};

const checkPrompt = (): Check[] => {
  const bundle = buildBundle(builtFiles(), '/work/map');
  const concept = bundle.concepts.find((candidate) => candidate.id === 'library');
  const stage = concept ? findStage(concept, 'basics') : null;
  if (!concept || !stage) return [{ label: 'built prompt: the sample has the stage', ok: false }];
  const first = buildBuiltPrompt({ bundle, concept, stage });
  const second = buildBuiltPrompt({ bundle, concept, stage });
  const expected = [
    '# Mark as built after merge: Basics (`library/basics`)',
    '- Shop (`step/shop`): 4 steps, 1 built',
    '  - Cart (`step/cart`) [built]',
    '- Audit (`step/audit`): 1 step, 0 built',
    '`feature/search`',
    '`feature/loans`',
    'node bin/requil.mjs map-brief /work/map',
    'entity set /work/map <kind/id> --set state=built --set "evidence={ file: <path in the repository> }"',
    'leave the step untouched and list it in your report',
    'Gate (`step/gate`): a stop gap built in this stage, removed in Reminders',
    '`requil-map-code`',
  ];
  const missing = expected.filter((text) => !first.includes(text));
  return [
    { label: 'built prompt: deterministic', ok: first === second },
    { label: 'built prompt: names the stage, areas with steps, switches, commands and rules', ok: !missing.length && first.endsWith('\n'), detail: missing.join(' | ') },
  ];
};

const checkEvidenceInput = (): Check[] => {
  const one = parseAssignmentValue(undefined, 'evidence', '{ repo: web, file: src/a.tsx }');
  const list = parseAssignmentValue(undefined, 'evidence', '[{ file: a.ts }, { commit: abc }]');
  return [
    {
      label: 'entity set: evidence takes a YAML flow value, one object becomes a list',
      ok: JSON.stringify(one) === JSON.stringify([{ repo: 'web', file: 'src/a.tsx' }]) && Array.isArray(list) && list.length === 2,
      detail: JSON.stringify({ one, list }),
    },
  ];
};

export const builtChecks = async (): Promise<Check[]> => [...checkBuiltState(), ...checkCounts(), ...checkPrompt(), ...checkEvidenceInput()];
