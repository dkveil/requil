import { buildBundle } from '@core/bundle';
import { checkStagesView, MapPanelLabelsSchema, parseStagesViewConfig, readDetailsConfig } from '@core/views';
import { knownStageParts } from '@entities/project/model/shell-ui';
import { baselineTexts } from '@features/concepts/model/baseline-texts';
import { buildStageParts } from '@features/concepts/model/build-stage-parts';
import { scopeGroups } from '@features/concepts/model/scope-groups';
import { stageMetaOf } from '@features/concepts/model/stage-meta';
import type { SwitchesGroupView } from '@features/switches';
import type { Check } from './sample-project';
import { STAGED_FILES } from './staged-sample';

const lines = (...parts: string[]) => `${parts.join('\n')}\n`;

const LABELS = MapPanelLabelsSchema.parse({});

const switchRow = (id: string, isOn: boolean) => ({ type: 'switch' as const, id, name: id, isOn, cost: '', badge: '', detailsLabel: '', isOpen: false });

const GROUPS: SwitchesGroupView[] = [
  { name: 'Core', counter: '2/4', isOpen: false, rows: [switchRow('search', true), switchRow('loans', false), switchRow('reminders', true), switchRow('export', false)] },
  { name: 'Look', counter: '0/2', isOpen: false, rows: [switchRow('theme-light', false), switchRow('theme-dark', false)] },
];

const SELECTION = { values: { search: true, reminders: true }, defaultsRev: 0 };

const library = () => {
  const concept = buildBundle(STAGED_FILES, '').concepts.find((candidate) => candidate.id === 'library');
  if (!concept) throw new Error('map panel checks: the library concept is missing');
  return concept;
};

const partsWith = (foldedStages: string[], shownStage: string, labels = LABELS, litStages: string[] = []) =>
  buildStageParts({
    concept: library(),
    owned: library().features,
    selection: SELECTION,
    groups: GROUPS,
    counts: { conceptId: 'library', name: 'Library', stages: [{ stageId: 'basics', name: 'Basics', nodes: 4, built: 1 }, { stageId: 'reminders', name: 'Reminders', nodes: 2, built: 2 }] },
    state: { openGroups: ['library/:not-planned/Look'], foldedStages, litStages, shownStage },
    labels,
  });

const checkLabels = (): Check[] => {
  const polish = buildBundle({ ...STAGED_FILES, 'details.yaml': lines('switches:', '  map:', '    notPlanned: Bez etapu', '    on: Włączone', '    status: { draft: szkic }') }, '');
  const map = readDetailsConfig(polish).switches.map;
  return [
    { label: 'map labels: English defaults', ok: LABELS.title === 'Map' && LABELS.notPlanned === 'Not planned' && LABELS.on === 'On' && LABELS.mapAfter === 'Map after stage' && LABELS.allStages === 'All stages', detail: JSON.stringify(LABELS).slice(0, 200) },
    {
      label: 'map labels: a project overrides some keys in details.yaml and keeps the other defaults',
      ok: map.notPlanned === 'Bez etapu' && map.on === 'Włączone' && map.status.draft === 'szkic' && map.status.done === 'done' && map.built === 'Built',
      detail: JSON.stringify({ notPlanned: map.notPlanned, on: map.on, status: map.status, built: map.built }),
    },
  ];
};

const checkParts = (): Check[] => {
  const parts = partsWith(['library/reminders'], '');
  const chosen = partsWith([], 'basics');
  const polish = partsWith([], '', { ...LABELS, notPlanned: 'Bez etapu' });
  const unplanned = parts.at(-1);
  const basics = parts.find((part) => part.id === 'basics');
  const reminders = parts.find((part) => part.id === 'reminders');
  return [
    {
      label: 'map panel: stages in order, then the unplanned part with its own address',
      ok: parts.map((part) => part.scope).join(',') === 'library/basics,library/reminders,library/:not-planned' && unplanned?.id === null && unplanned.name === 'Not planned',
      detail: parts.map((part) => `${part.scope}:${part.name}`).join(','),
    },
    { label: 'map panel: the unplanned part takes its name from the labels', ok: polish.at(-1)?.name === 'Bez etapu', detail: polish.at(-1)?.name },
    { label: 'map panel: a folded stage comes from foldedStages, the others stay expanded', ok: !!reminders?.isFolded && !basics?.isFolded && !unplanned?.isFolded },
    {
      label: 'map panel: with a stage chosen, the later stages and the unplanned part are off the map',
      ok: chosen.map((part) => part.isOffMap).join(',') === 'false,true,true',
      detail: chosen.map((part) => part.isOffMap).join(','),
    },
    { label: 'map panel: switched on counts per part', ok: basics?.ticked.join(',') === 'search' && basics.total === 2 && unplanned?.total === 3, detail: JSON.stringify({ basics: basics?.ticked, unplanned: unplanned?.total }) },
    {
      label: 'map panel: the open groups of a part are keyed by its address',
      ok: !!unplanned?.groups.find((group) => group.name === 'Look')?.isOpen && !basics?.groups.some((group) => group.isOpen),
      detail: JSON.stringify(unplanned?.groups.map((group) => [group.name, group.isOpen])),
    },
  ];
};

const checkMeta = (): Check[] => {
  const [basics, reminders] = partsWith([], '');
  const progress = basics ? stageMetaOf(basics, LABELS) : null;
  const done = reminders ? stageMetaOf(reminders, LABELS) : null;
  const empty = stageMetaOf({ ticked: [], total: 3, nodes: 0, built: 0 }, LABELS);
  return [
    {
      label: 'map panel: stage counts get words and tooltips',
      ok: progress?.on === '1/2' && progress.built === '1/4' && progress.builtShare === 25 && !progress.isDone && progress.onHint === 'Switched on: 1 of 2 features' && progress.builtHint === 'Built: 1 of 4 planned steps in the tree views',
      detail: JSON.stringify(progress),
    },
    { label: 'map panel: a stage with every planned step built is done', ok: !!done?.isDone && done.builtHint === 'Done: all 2 planned steps are built', detail: JSON.stringify(done) },
    { label: 'map panel: a stage without planned steps has no built count', ok: empty.built === null && empty.builtShare === 0, detail: JSON.stringify(empty) },
  ];
};

const checkGroupsAndBaseline = (): Check[] => {
  const [core] = scopeGroups(GROUPS, 'library/basics', [], LABELS, (row) => row.type === 'switch' && ['search', 'loans'].includes(row.id));
  const choice = scopeGroups([{ name: 'Questions', counter: '4', isOpen: false, rows: GROUPS[0]?.rows ?? [] }], 'x', [], LABELS, () => true)[0];
  const nothing = baselineTexts(false, { tracks: true, built: 0 }, { ...LABELS, nothingBuilt: 'nic jeszcze nie zbudowano' });
  const some = baselineTexts(false, { tracks: true, built: 3 }, { ...LABELS, builtCount: 'zbudowane: {count}' });
  return [
    { label: 'map panel: a group count keeps the short form and gets a descriptive hint', ok: core?.counter === '1/2' && core.counterHint === 'Core: 1 of 2 switched on', detail: JSON.stringify(core && { counter: core.counter, hint: core.counterHint }) },
    { label: 'map panel: a count without a fraction gets the plain hint', ok: choice?.counterHint === 'Questions: 4', detail: choice?.counterHint },
    { label: 'map panel: the current state row texts come from the labels', ok: nothing.count === 'nic jeszcze nie zbudowano' && nothing.isDisabled && some.count === 'zbudowane: 3', detail: JSON.stringify({ nothing, some }) },
  ];
};

const checkFolded = (): Check[] => {
  const known = knownStageParts([library()], ['library/basics', 'library/gone', 'library/:not-planned', 'other/basics', 'library/basics']);
  return [{ label: 'map panel: foldedStages drops stale addresses and repeats on load', ok: known.join(',') === 'library/basics,library/:not-planned', detail: known.join(',') }];
};

const checkStagesLabels = (): Check[] => {
  const plain = parseStagesViewConfig({ id: 'stages', name: 'Stages', type: 'stages' });
  const polish = parseStagesViewConfig({ id: 'etapy', name: 'Etapy', type: 'stages', labels: { scope: 'Zakres', status: { draft: 'Szkic' }, stepsMany: 'kroki: {count} · zbudowane: {built}' } });
  const wrong = checkStagesView({ id: 'bad', name: 'Bad', type: 'stages', labels: { scope: 3 } });
  return [
    { label: 'stages labels: English defaults without a labels key', ok: plain.config?.labels.scope === 'Scope' && plain.config.labels.showMapAfter === 'Show the map after this stage', detail: plain.error ?? '' },
    {
      label: 'stages labels: a view overrides some texts and keeps the other defaults',
      ok: polish.config?.labels.scope === 'Zakres' && polish.config.labels.status.draft === 'Szkic' && polish.config.labels.status.done === 'Done' && polish.config.labels.stepsMany.startsWith('kroki'),
      detail: polish.error ?? '',
    },
    { label: 'stages labels: a label that is not text is a view configuration error', ok: !!wrong && wrong.includes('labels'), detail: String(wrong) },
  ];
};

export const mapPanelChecks = async (): Promise<Check[]> => [...checkLabels(), ...checkParts(), ...checkMeta(), ...checkGroupsAndBaseline(), ...checkFolded(), ...checkStagesLabels()];
