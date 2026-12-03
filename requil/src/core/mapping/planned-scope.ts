import { code } from '@core/agent-docs/markdown-table';
import type { ImpactLine, ImpactTarget } from '@core/impact';
import { formatAddress } from '@core/index/address';
import type { Bundle, ConceptDef, ConceptStatus } from '@core/model';
import { createSwitchEngine, type SwitchEngine } from '@core/switches';

const PLANNED_STATUSES: ConceptStatus[] = ['accepted', 'in-progress'];
const STATE_KEY = 'state';
const FEATURE_ONLY_MARK = 'feature only';
const NO_STATE_MARK = 'no state';
const BLOCK_SEPARATOR = '\n\n';

type ScopeContext = { bundle: Bundle; engine: SwitchEngine; kind: string };

const stateOf = (data: Record<string, unknown> | undefined) => {
  const state = data?.[STATE_KEY];
  return typeof state === 'string' ? state : null;
};

const targetMark = (bundle: Bundle, target: ImpactTarget) => {
  const entity = (bundle.entities[target.kind] ?? []).find((candidate) => candidate.id === target.id);
  if (!entity) return FEATURE_ONLY_MARK;
  return stateOf(entity.data) ?? NO_STATE_MARK;
};

const impactLine = (bundle: Bundle, line: ImpactLine) => {
  if (!line.target) return `  - ${line.text}`;
  return `  - [${targetMark(bundle, line.target)}] ${line.text} (${code(formatAddress(line.target.kind, line.target.id))})`;
};

const featureBlock = (context: ScopeContext, id: string) => {
  const { bundle, engine, kind } = context;
  const entity = (bundle.entities[kind] ?? []).find((candidate) => candidate.id === id);
  const name = engine.switchView(id)?.name || id;
  const state = stateOf(entity?.data);
  const head = `- ${name} (${code(kind ? formatAddress(kind, id) : id)})${state ? `, feature state: ${state}` : ''}`;
  const lines = engine
    .impact(id)
    .groups.flatMap((group) => group.lines)
    .map((line) => impactLine(bundle, line));
  return [head, ...(lines.length ? lines : ['  - no impact lines: read the feature file for what it brings'])].join('\n');
};

const featureList = (context: ScopeContext, ids: string[]) => (ids.length ? ids.map((id) => featureBlock(context, id)).join('\n') : 'No features.');

const conceptBlock = (context: ScopeContext, concept: ConceptDef) => {
  const stages = concept.stages ?? [];
  const head = `### ${concept.name} (${code(concept.id)}), status ${concept.status}`;
  if (!stages.length) return [head, featureList(context, concept.features)].join(BLOCK_SEPARATOR);
  const staged = new Set(stages.flatMap((stage) => stage.features));
  const loose = concept.features.filter((id) => !staged.has(id));
  return [
    head,
    ...stages.flatMap((stage) => [`#### Stage ${stage.name} (${code(`${concept.id}/${stage.id}`)})`, featureList(context, stage.features)]),
    ...(loose.length ? ['#### Not in a stage', featureList(context, loose)] : []),
  ].join(BLOCK_SEPARATOR);
};

export const plannedConcepts = (bundle: Bundle) => bundle.concepts.filter((concept) => PLANNED_STATUSES.includes(concept.status));

export const plannedScopeSection = (bundle: Bundle): string => {
  const concepts = plannedConcepts(bundle);
  const head = '## Planned scope that may now be built';
  if (!concepts.length) return [head, `No concept has status ${PLANNED_STATUSES.join(' or ')}: every change is either unplanned or already on the map.`].join(BLOCK_SEPARATOR);
  const engine = createSwitchEngine(bundle);
  const context: ScopeContext = { bundle, engine, kind: engine.config?.kind ?? '' };
  const legend = [
    'Each line is something a feature brings, with a mark for its target entity on the map:',
    `${code('[built]')}, ${code('[planned]')}, ${code('[concept]')} or ${code(`[${NO_STATE_MARK}]`)} is the ${code('state')} of that entity; ${code(`[${FEATURE_ONLY_MARK}]`)} means the entity exists only inside the feature.`,
    'The mark describes the target entity, not the line: a new item on a built entity is still planned until the item itself is in the entity with state: built.',
  ].join(' ');
  return [head, legend, ...concepts.map((concept) => conceptBlock(context, concept))].join(BLOCK_SEPARATOR);
};
