import { CONCEPT_TARGET, featureKindsOf, parentRefFields, STAGE_TARGET } from '@core/data';
import { compareText, type IndexEdge, type ProjectIndex } from '@core/index';
import type { Bundle } from '@core/model';
import { createSwitchEngine } from '@core/switches';

import { code } from './markdown-table';

const FIRST_SENTENCE_PATTERN = /^[^.!?]*[.!?]?/;

export const firstSentence = (text: string | undefined) => (text ? (FIRST_SENTENCE_PATTERN.exec(text.trim())?.[0] ?? '').trim() : '');

export const kindLines = (bundle: Bundle) =>
  Object.values(bundle.kinds)
    .sort((left, right) => compareText(left.id, right.id))
    .map((kind) => `- ${code(kind.id)} ${kind.plural ?? kind.name} (${bundle.entities[kind.id]?.length ?? 0}): ${firstSentence(kind.description)}`);

const refTargets = (kind?: string, kinds?: string[]) => [...(kind ? [kind] : []), ...(kinds ?? [])].join('|');

export const hierarchyLine = (bundle: Bundle) => {
  const children = Object.values(bundle.kinds).flatMap((kind) =>
    Object.entries(kind.fields).flatMap(([field, def]) => (def.type === 'children' ? [`${code(`${kind.id}.${field}`)} -> ${def.kind}`] : [])),
  );
  const parents = Object.keys(bundle.kinds).flatMap((kind) =>
    parentRefFields(bundle, kind).map(([field, def]) => `${code(`${kind}.${field}`)} -> ${refTargets(def.kind, def.kinds)} (parent)`),
  );
  const pairs = [...children, ...parents].sort(compareText);
  return pairs.length ? `Hierarchies: ${pairs.join(', ')}.` : '';
};

export const targetsLine = (bundle: Bundle, index: ProjectIndex) => {
  const [switchKind] = featureKindsOf(bundle);
  const concepts = index.entities.filter((entity) => entity.kind === CONCEPT_TARGET).length;
  const stages = index.entities.filter((entity) => entity.kind === STAGE_TARGET).length;
  const parts = [
    ...(switchKind ? [`features ${code('@feature/<id>')} (= ${code(`${switchKind}/<id>`)})`] : []),
    ...(concepts ? [`concepts ${code('@concept/<id>')} (${concepts})`] : []),
    ...(stages ? [`stages ${code('@stage/<concept>/<stage>')} (${stages})`] : []),
  ];
  return parts.length ? `Link targets beside entities: ${parts.join(', ')}; in wikilinks, ${code('ref')} fields (${code('kind: "@feature"')}) and every query.` : '';
};

export const viewsLine = (bundle: Bundle) =>
  bundle.views.length ? `UI views: ${bundle.views.map((view) => `${view.name} (${code(view.id)}, ${view.type})`).join(', ')}.` : '';

export const usesLine = (bundle: Bundle) => {
  const uses = bundle.project.uses ?? [];
  if (!uses.length) return '';
  return `Linked projects (${code('uses')}): ${uses.map((use) => `${code(use.as)} -> ${code(use.path)}`).join(', ')}; address ${code('alias:kind/id')}, run commands for them in their directory.`;
};

const countBy = (values: string[]) => {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()];
};

export const switchesLine = (bundle: Bundle, switchKind: string | null) => {
  if (!switchKind) return '';
  const engine = createSwitchEngine(bundle);
  const views = engine.switches();
  const groups = countBy(views.map((view) => view.group).filter(Boolean)).map(([group, count]) => `${group} (${count})`);
  const choices = [...new Set(views.map((view) => view.choice).filter(Boolean))].map((choice) => engine.choiceName(choice));
  const parts = [`Switches: ${code(switchKind)} entities (${views.length}), overlays in ${code('switches.yaml')}.`];
  if (groups.length) parts.push(`Switch groups: ${groups.join(', ')}.`);
  if (choices.length) parts.push(`Choices (exactly one variant): ${choices.join(', ')}.`);
  return parts.join(' ');
};

const mostReferenced = (index: ProjectIndex): string | null => {
  let best: { address: string; count: number } | null = null;
  for (const entity of index.entities) {
    const count = (index.incoming.get(entity.address) ?? []).filter((edge: IndexEdge) => edge.rel === 'ref').length;
    if (!best || count > best.count) best = { address: entity.address, count };
  }
  return best && best.count ? best.address : (index.entities[0]?.address ?? null);
};

const deepestNode = (index: ProjectIndex): string | null =>
  index.tree.reduce<{ address: string; depth: number } | null>((best, row) => (!best || row.depth > best.depth ? row : best), null)?.address ?? null;

export type IndexExamples = { entity: string; target: string; source: string; node: string | null; switchId: string | null };

export const indexExamples = (index: ProjectIndex): IndexExamples => {
  const target = mostReferenced(index) ?? '<address>';
  const source = index.edges[0]?.from ?? target;
  return { entity: target, target, source, node: deepestNode(index), switchId: index.impact[0]?.switch ?? null };
};
