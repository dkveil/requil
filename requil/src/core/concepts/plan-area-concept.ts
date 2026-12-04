import { readText } from '@core/data';
import type { AreaNodeInput, Bundle, EntityData } from '@core/model';
import { loadSwitchesConfig } from '@core/switches';
import { uniqueSlug } from '@shared/lib/slugify';
import { conceptOwners } from './mask-switch-state';
import { planAreaTarget, type AreaRestage, type AreaTarget, type PlannedTarget } from './plan-area-target';

export type AreaMember = { kind: string; id: string; when: string; isEntity: boolean };

export type AreaConceptRequest = { name: string; entry: AreaMember; members: AreaMember[]; fields?: EntityData; target?: AreaTarget };

export type AreaSwitch = { id: string; name: string };

export type AreaMove = AreaSwitch & { conceptId: string; conceptName: string };

export type NewAreaSwitch = { kind: string; id: string; data: EntityData };

export type AreaConceptPlan = Omit<PlannedTarget, 'restaged'> & {
  name: string;
  stepCount: number;
  entry: { kind: string; id: string };
  conditionField: string;
  areaSwitch: AreaSwitch & { isNew: boolean };
  newSwitch: NewAreaSwitch | null;
  joined: AreaSwitch[];
  areaFeatures: string[];
  moves: AreaMove[];
  restaged: (AreaRestage & { name: string })[];
};

export type AreaConceptPlanResult = { plan: AreaConceptPlan; error: null } | { plan: null; error: string };

const refuse = (error: string): AreaConceptPlanResult => ({ plan: null, error });

const isBlank = (value: unknown) => value == null || (typeof value === 'string' && !value.trim());

const filledFields = (fields: EntityData) => Object.fromEntries(Object.entries(fields).filter(([, value]) => !isBlank(value)));

export const resolveAreaMember = (bundle: Bundle, node: AreaNodeInput): AreaMember => {
  const entity = (bundle.entities[node.kind] ?? []).find((candidate) => candidate.id === node.id);
  if (!entity) return { kind: node.kind, id: node.id, when: node.when ?? '', isEntity: false };
  return { kind: node.kind, id: node.id, when: readText(entity.data, bundle.conditions.when), isEntity: true };
};

const uniqueMembers = (entry: AreaMember, members: AreaMember[]) => {
  const seen = new Set<string>();
  return [entry, ...members].filter((member) => {
    const key = `${member.kind}/${member.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const planAreaConcept = (bundle: Bundle, request: AreaConceptRequest): AreaConceptPlanResult => {
  const config = loadSwitchesConfig(bundle).config;
  if (!config) return refuse('The project has no valid switches.yaml, so there is no switch to tie the area to.');
  const conditionField = bundle.conditions.when;
  if (!conditionField) return refuse('The project names no presence condition field (conditions.when in project.yaml).');
  const name = request.name.trim();
  if (!name) return refuse('The area needs a name.');
  const { entry } = request;
  if (!entry.isEntity) return refuse(`The first step ${entry.kind}/${entry.id} has no entity file, so it cannot carry a condition.`);
  const switches = new Map((bundle.entities[config.kind] ?? []).map((entity) => [entity.id, entity]));
  const switchName = (id: string) => readText(switches.get(id)?.data, config.fields.name) || name;
  const switchOf = (id: string): AreaSwitch => ({ id, name: switchName(id) });
  if (entry.when && !switches.has(entry.when)) return refuse(`The condition of ${entry.kind}/${entry.id} points at “${entry.when}”, which is not a ${config.kind}.`);
  const members = uniqueMembers(entry, request.members);
  const areaId = entry.when || uniqueSlug(name, new Set(switches.keys()));
  const newSwitch: NewAreaSwitch | null = entry.when
    ? null
    : { kind: config.kind, id: areaId, data: { ...filledFields(request.fields ?? {}), [config.fields.name]: name, [config.fields.default]: true } };
  const joinedIds = [...new Set(members.map((member) => member.when).filter((id) => id && id !== areaId && switches.has(id)))];
  const areaFeatures = [areaId, ...joinedIds];
  const planned = planAreaTarget({ concepts: bundle.concepts, name, target: request.target ?? {}, areaFeatures });
  if (planned.error != null) return refuse(planned.error);
  const { target } = planned;
  const owners = conceptOwners(bundle.concepts);
  const moves = areaFeatures.flatMap((id): AreaMove[] => {
    const owner = owners.get(id);
    return owner && owner.id !== target.concept.id ? [{ ...switchOf(id), conceptId: owner.id, conceptName: owner.name }] : [];
  });
  return {
    error: null,
    plan: {
      ...target,
      name,
      stepCount: members.length,
      entry: { kind: entry.kind, id: entry.id },
      conditionField,
      areaSwitch: { ...switchOf(areaId), isNew: !!newSwitch },
      newSwitch,
      joined: joinedIds.map(switchOf),
      areaFeatures,
      moves,
      restaged: target.restaged.map((item) => ({ ...item, name: switchName(item.id) })),
    },
  };
};
