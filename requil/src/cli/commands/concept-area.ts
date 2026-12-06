import { defAtPath, isRecord, parseFieldInput } from '@core/data';
import type { AreaConceptPlan } from '@core/concepts';
import type { CreateAreaConceptInput, EntityData, FieldDef, KindDef } from '@core/model';
import { loadSwitchesConfig } from '@core/switches';
import { collectEntityArea, entityTitle } from '@core/views';
import { createAreaConcept, loadProject, stageAreaConcept } from '@server/project-fs';
import { runConceptAreaPlan } from './concept-area-plan';

import { flagString, flagValues, type ParsedArgs } from '../parse-args';

const USAGE =
  'Usage: concept area <project dir> <kind/id> [--concept <id> | --name <name>] [--stage <id> | --new-stage <name>] [--remove] [--switch [--set key=value ...]] [--dry-run]';
const ADDRESS_SEPARATOR = '/';
const ASSIGNMENT_SEPARATOR = '=';
const PATH_SEPARATOR = '.';

const failWith = (error: string) => {
  console.error(error);
  return 1;
};

const assignPath = (data: EntityData, path: string, value: unknown) => {
  const parts = path.split(PATH_SEPARATOR);
  const last = parts.pop() ?? path;
  let target = data;
  for (const part of parts) {
    const next = target[part];
    const child: EntityData = isRecord(next) ? next : {};
    target[part] = child;
    target = child;
  }
  target[last] = value;
};

const parseAssignments = (kind: KindDef | undefined, assignments: string[]): EntityData | string => {
  const shape: FieldDef | undefined = kind ? { type: 'object', fields: kind.fields } : undefined;
  const data: EntityData = {};
  for (const assignment of assignments) {
    const separator = assignment.indexOf(ASSIGNMENT_SEPARATOR);
    if (separator <= 0) return `--set expects key=value, got “${assignment}”.`;
    const key = assignment.slice(0, separator).trim();
    assignPath(data, key, parseFieldInput(defAtPath(shape, key), assignment.slice(separator + 1)));
  }
  return data;
};

const quoted = (items: { id: string; name: string }[]) => (items.length ? items.map((item) => `${item.id} “${item.name}”`).join(', ') : 'none');

const targetLine = ({ concept, stage }: AreaConceptPlan) => {
  const conceptText = concept.isNew ? `new concept “${concept.name}” (${concept.id})` : `concept “${concept.name}” (${concept.id})`;
  const stageText = stage ? `${stage.isNew ? 'new stage at the end' : 'stage'} “${stage.name}” (${stage.id})` : 'no stage';
  return `- Target: ${conceptText}, ${stageText}`;
};

const planLines = (plan: AreaConceptPlan, switchKind: string, nested: string[]) => [
  `- Steps in the area: ${plan.stepCount}`,
  plan.areaSwitch.isNew
    ? `- Switch: new ${switchKind}/${plan.areaSwitch.id} “${plan.areaSwitch.name}”, on by default, set as ${plan.conditionField} on ${plan.entry.kind}/${plan.entry.id}`
    : `- Switch: reused ${switchKind}/${plan.areaSwitch.id} “${plan.areaSwitch.name}”, nothing created`,
  `- Joining: ${quoted(plan.joined)}`,
  `- Moving from other concepts: ${plan.moves.length ? plan.moves.map((move) => `${move.id} from ${move.conceptId}`).join(', ') : 'none'}`,
  `- Moving from other stages: ${plan.restaged.length ? plan.restaged.map((item) => `${item.id} from “${item.fromStage}”`).join(', ') : 'none'}`,
  targetLine(plan),
  `- Nested areas hidden with it: ${nested.length ? nested.join(', ') : 'none'}`,
];

const runSwitchArea = (parsed: ParsedArgs, dir: string, kind: string, id: string) => {
  const conceptId = flagString(parsed, 'concept');
  const name = flagString(parsed, 'name');
  if (!conceptId === !name) return failWith('Give either --concept <id> or --name <name>.');
  const bundle = loadProject(dir);
  const area = collectEntityArea(bundle, kind, id);
  if (!area) return failWith(`There is no entity ${kind}/${id}.`);
  const switchKind = loadSwitchesConfig(bundle).config?.kind ?? '';
  const fields = parseAssignments(bundle.kinds[switchKind], flagValues(parsed, 'set'));
  if (typeof fields === 'string') return failWith(fields);
  const stageId = flagString(parsed, 'stage');
  const newStage = flagString(parsed, 'new-stage');
  const input: CreateAreaConceptInput = {
    name: name ?? area.title,
    entry: area.entry,
    members: area.members,
    fields,
    ...(conceptId ? { concept: conceptId } : { conceptName: name ?? '' }),
    ...(stageId ? { stage: stageId } : {}),
    ...(newStage != null ? { newStage } : {}),
  };
  const nested = area.nested.map((entity) => `${entity.kind}/${entity.id} “${entityTitle(bundle, entity)}”`);
  if (parsed.flags['dry-run']) {
    const staged = stageAreaConcept(dir, input);
    if (staged.error != null) return failWith(staged.error);
    console.log([`Plan for ${kind}/${id} (dry run, nothing written):`, ...planLines(staged.plan, switchKind, nested)].join('\n'));
    return 0;
  }
  const result = createAreaConcept(dir, input);
  if (result.error != null) return failWith(result.error);
  console.log([`Planned ${kind}/${id}:`, ...planLines(result.plan, switchKind, nested), `Written: ${result.written.join(', ')}`].join('\n'));
  return 0;
};

export const runConceptArea = (parsed: ParsedArgs) => {
  const [, dir, address] = parsed.positional;
  if (!dir || !address || !address.includes(ADDRESS_SEPARATOR)) return failWith(USAGE);
  const [kind = '', id = ''] = address.split(ADDRESS_SEPARATOR);
  if (parsed.flags.switch && parsed.flags.remove) return failWith('--remove clears the own plannedBy; it does not go with --switch.');
  if (parsed.flags.switch) return runSwitchArea(parsed, dir, kind, id);
  return runConceptAreaPlan(parsed, { kind, id, dir, bundle: loadProject(dir) });
};
