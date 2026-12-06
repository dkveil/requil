import { buildBundle } from '@core/bundle';
import { createMemberReader, createStageHighlight, featuresIn } from '@core/concepts';
import { knownStageParts } from '@entities/project/model/shell-ui';
import { builtFiles } from './built-sample';
import type { Check } from './sample-project';

const lines = (...parts: string[]) => `${parts.join('\n')}\n`;

const step = (id: string, fields: string[] = []) => lines('---', `id: ${id}`, `name: ${id}`, ...fields, '---');

const bundle = () =>
  buildBundle(
    builtFiles({
      'entities/step/_order.yaml': lines('[home, shop, cart, pay, admin, audit, gate, search-box, export-box, plain]'),
      'entities/step/home.md': step('home', ['kids: [shop, admin, search-box, export-box, plain]']),
      'entities/step/search-box.md': step('search-box', ['when: search']),
      'entities/step/export-box.md': step('export-box', ['notes:', '  - { text: Export button, when: export }']),
      'entities/step/plain.md': step('plain'),
    }),
    '',
  );

const dataOf = (id: string) => bundle().entities.step?.find((entity) => entity.id === id)?.data ?? {};

const checkHighlight = (): Check[] => {
  const { concepts } = bundle();
  const basics = createStageHighlight(concepts, ['library/basics', 'library/gone', 'nope/basics']);
  const unplanned = createStageHighlight(concepts, ['library/:not-planned']);
  const none = createStageHighlight(concepts, ['library/gone']);
  return [
    { label: 'highlight: a lit stage lists its features, stale addresses are dropped', ok: basics?.parts.length === 1 && [...(basics?.features ?? [])].sort().join(',') === 'loans,search', detail: JSON.stringify({ parts: basics?.parts, features: [...(basics?.features ?? [])] }) },
    { label: 'highlight: the unplanned part lists the concept features in no stage', ok: [...(unplanned?.features ?? [])].sort().join(',') === 'export,theme-dark,theme-light', detail: [...(unplanned?.features ?? [])].join(',') },
    { label: 'highlight: nothing valid lit means no highlight', ok: none === null },
    { label: 'highlight: featuresIn collects every nested condition', ok: featuresIn({ when: 'a', notes: [{ when: 'b' }, { text: 'x', items: [{ when: 'c' }] }] }, 'when').join(',') === 'a,b,c' },
  ];
};

const checkMembers = (): Check[] => {
  const source = bundle();
  const basics = createStageHighlight(source.concepts, ['library/basics']);
  const unplanned = createStageHighlight(source.concepts, ['library/:not-planned']);
  if (!basics || !unplanned) return [{ label: 'highlight: the sample has stages', ok: false }];
  const inBasics = createMemberReader(source, basics);
  const inUnplanned = createMemberReader(source, unplanned);
  const shop = dataOf('shop');
  return [
    { label: 'members: an own plannedBy in the stage is a member', ok: inBasics({ data: shop }) === 'library' && inBasics({ data: dataOf('audit') }) === 'library' },
    { label: 'members: a step inherits the plan of its nearest planned ancestor', ok: inBasics({ data: dataOf('cart'), ancestors: [shop] }) === 'library' && inBasics({ data: dataOf('cart') }) === null },
    { label: 'members: a step whose condition is a feature of the stage is a member', ok: inBasics({ data: dataOf('search-box') }) === 'library' },
    { label: 'members: a step with a nested item that depends on a feature of the stage is a member', ok: inUnplanned({ data: dataOf('export-box') }) === 'library' && inBasics({ data: dataOf('export-box') }) === null },
    { label: 'members: an origin feature passed by the view counts (added by a switch)', ok: inBasics({ data: {}, features: ['loans'] }) === 'library' && inBasics({ data: {}, features: ['export'] }) === null },
    { label: 'members: the unplanned part holds plannedBy without a stage', ok: inUnplanned({ data: dataOf('admin') }) === 'library' && inBasics({ data: dataOf('admin') }) === null },
    { label: 'members: baseline steps are not members', ok: inBasics({ data: dataOf('plain') }) === null && inUnplanned({ data: dataOf('home') }) === null },
  ];
};

const checkState = (): Check[] => {
  const kept = knownStageParts(bundle().concepts, ['library/reminders', 'library/old', 'library/:not-planned']);
  return [{ label: 'highlight: litStages drops stale addresses on load', ok: kept.join(',') === 'library/reminders,library/:not-planned', detail: kept.join(',') }];
};

export const highlightChecks = async (): Promise<Check[]> => [...checkHighlight(), ...checkMembers(), ...checkState()];
