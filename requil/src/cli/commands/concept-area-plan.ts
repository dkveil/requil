import type { AreaStagePlan } from '@core/concepts';
import type { Bundle, PlanAreaInput } from '@core/model';
import { collectEntityPlanArea, entityTitle } from '@core/views';
import { stageAreaStage, writeAreaStage } from '@server/project-fs';
import { flagString, type ParsedArgs } from '../parse-args';

type PlanTarget = { kind: string; id: string; dir: string; bundle: Bundle };

const failWith = (error: string) => {
  console.error(error);
  return 1;
};

const targetLine = ({ concept, stage, plannedBy }: AreaStagePlan) => {
  if (!concept || !plannedBy) return '- Target: none, the own plan is removed';
  const conceptText = concept.isNew ? `new concept “${concept.name}” (${concept.id})` : `concept “${concept.name}” (${concept.id})`;
  const stageText = stage ? `${stage.isNew ? 'new stage at the end' : 'stage'} “${stage.name}” (${stage.id})` : 'no stage yet';
  return `- Target: ${conceptText}, ${stageText}`;
};

const planLines = (plan: AreaStagePlan, stepCount: number, nested: string[]) => [
  `- Steps in the area: ${stepCount}`,
  `- plannedBy on ${plan.entry.kind}/${plan.entry.id}: ${plan.plannedBy ?? '(removed)'} (was: ${plan.previous || 'none'})${plan.isChange ? '' : ', unchanged'}`,
  targetLine(plan),
  `- Nested areas keeping their own plan: ${nested.length ? nested.join(', ') : 'none'}`,
];

const conceptChoice = (parsed: ParsedArgs, bundle: Bundle): Pick<PlanAreaInput, 'concept' | 'conceptName'> | string => {
  const conceptId = flagString(parsed, 'concept');
  const name = flagString(parsed, 'name');
  if (conceptId && name) return 'Give either --concept <id> or --name <name>, not both.';
  if (conceptId) return { concept: conceptId };
  if (name) return { conceptName: name };
  const [only, ...others] = bundle.concepts;
  if (only && !others.length) return { concept: only.id };
  return `Give --concept <id> or --name <name>; the project has ${bundle.concepts.length} concepts.`;
};

const inputOf = (parsed: ParsedArgs, { kind, id, bundle }: PlanTarget, title: string): PlanAreaInput | string => {
  const entry = { kind, id };
  if (parsed.flags.remove) return { entry, remove: true };
  const concept = conceptChoice(parsed, bundle);
  if (typeof concept === 'string') return concept;
  const stage = flagString(parsed, 'stage');
  const newStage = flagString(parsed, 'new-stage');
  return { entry, name: title, ...concept, ...(stage ? { stage } : {}), ...(newStage != null ? { newStage } : {}) };
};

export const runConceptAreaPlan = (parsed: ParsedArgs, target: PlanTarget) => {
  const { kind, id, dir, bundle } = target;
  if (parsed.values?.set?.length) return failWith('--set fills the fields of a new switch; add --switch to make the area switchable.');
  const area = collectEntityPlanArea(bundle, kind, id);
  if (!area) return failWith(`There is no entity ${kind}/${id}.`);
  const input = inputOf(parsed, target, area.title);
  if (typeof input === 'string') return failWith(input);
  const nested = area.nested.map((entity) => `${entity.kind}/${entity.id} “${entityTitle(bundle, entity)}”`);
  if (parsed.flags['dry-run']) {
    const staged = stageAreaStage(dir, input);
    if (staged.error != null) return failWith(staged.error);
    console.log([`Plan for ${kind}/${id} (dry run, nothing written):`, ...planLines(staged.plan, area.members.length, nested)].join('\n'));
    return 0;
  }
  const result = writeAreaStage(dir, input);
  if (result.error != null) return failWith(result.error);
  console.log([`Planned ${kind}/${id}:`, ...planLines(result.plan, area.members.length, nested), `Written: ${result.written.length ? result.written.join(', ') : 'nothing'}`].join('\n'));
  return 0;
};
