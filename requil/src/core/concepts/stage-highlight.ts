import { isRecord } from '@core/data';
import type { Bundle, ConceptDef } from '@core/model';
import { conceptStages, stageIndexByFeature } from './concept-stages';
import { conceptOwners } from './mask-switch-state';
import { createPlanResolver, type NodePlan } from './node-plan';
import { resolveStageParts, type StagePart } from './stage-parts';

export type HighlightMember = { plan?: NodePlan | null; features?: readonly string[] };

export type StageHighlight = {
  parts: StagePart[];
  features: ReadonlySet<string>;
  isPlanLit: (plan: NodePlan | null | undefined) => boolean;
  isFeatureLit: (feature: string | null | undefined) => boolean;
  conceptOf: (member: HighlightMember) => string | null;
};

export type MemberInput = { data: unknown; ancestors?: unknown[]; features?: readonly (string | null | undefined)[] };

export type MemberReader = (input: MemberInput) => string | null;

const partFeatures = (concepts: ConceptDef[], part: StagePart): string[] => {
  const concept = concepts.find((candidate) => candidate.id === part.conceptId);
  if (!concept) return [];
  const owners = conceptOwners(concepts);
  const owned = concept.features.filter((feature) => owners.get(feature)?.id === concept.id);
  const stageOf = stageIndexByFeature(concept);
  if (!part.stageId) return owned.filter((feature) => !stageOf.has(feature));
  const index = conceptStages(concept).findIndex((stage) => stage.id === part.stageId);
  return owned.filter((feature) => stageOf.get(feature) === index);
};

export const createStageHighlight = (concepts: ConceptDef[], addresses: readonly string[]): StageHighlight | null => {
  const parts = resolveStageParts(concepts, addresses);
  if (!parts.length) return null;
  const featureConcept = new Map<string, string>();
  for (const part of parts) for (const feature of partFeatures(concepts, part)) featureConcept.set(feature, part.conceptId);
  const isPlanLit = (plan: NodePlan | null | undefined) => !!plan && parts.some((part) => part.conceptId === plan.conceptId && part.stageId === plan.stageId);
  const isFeatureLit = (feature: string | null | undefined) => !!feature && featureConcept.has(feature);
  return {
    parts,
    features: new Set(featureConcept.keys()),
    isPlanLit,
    isFeatureLit,
    conceptOf: ({ plan, features = [] }) => {
      if (plan && isPlanLit(plan)) return plan.conceptId;
      const feature = features.find(isFeatureLit);
      return feature ? (featureConcept.get(feature) ?? null) : null;
    },
  };
};

export const featuresIn = (data: unknown, field: string): string[] => {
  if (!field) return [];
  const found: string[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!isRecord(value)) return;
    const own = value[field];
    if (typeof own === 'string' && own) found.push(own);
    Object.values(value).forEach(visit);
  };
  visit(data);
  return found;
};

export const createMemberReader = (bundle: Bundle, highlight: StageHighlight): MemberReader => {
  const resolvePlan = createPlanResolver(bundle);
  const field = bundle.conditions.when ?? '';
  return ({ data, ancestors = [], features = [] }) =>
    highlight.conceptOf({
      plan: resolvePlan([data, ...ancestors]),
      features: [...featuresIn(data, field), ...features.filter((feature): feature is string => !!feature)],
    });
};
