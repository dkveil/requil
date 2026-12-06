import { z } from '@shared/lib/zod-setup';

export const PlanDialogLabelsSchema = z.object({
  concept: z.string().default('Concept'),
  newConcept: z.string().default('New concept…'),
  newConceptName: z.string().default('Name of the new concept'),
  stage: z.string().default('Stage'),
  noStage: z.string().default('No stage yet'),
  newStage: z.string().default('New stage'),
  newStageName: z.string().default('Name of the new stage'),
  stageNameRequired: z.string().default('The new stage needs a name.'),
  lifetime: z.string().default('Lifetime'),
  temporary: z.string().default('Temporary'),
  removedIn: z.string().default('Removed in'),
  untilOpen: z.string().default('Until: not decided'),
  until: z.string().default('Until {stage}'),
  stepsOne: z.string().default('1 step: “{label}”.'),
  stepsMany: z.string().default('{count} steps: “{label}” and {below} below it.'),
  keepOwn: z.string().default('Keep their own plan: {items}.'),
  keepOwnItem: z.string().default('“{label}” ({plan})'),
  todayNone: z.string().default('Today: not planned.'),
  todaySwitch: z.string().default('Today: its switch puts it into {plan}, and that wins over a plan written here.'),
  todayHere: z.string().default('Today: planned here as {plan}.'),
  todayInherited: z.string().default('Today: inherits {plan}.'),
  todayInheritedFrom: z.string().default('Today: inherits {plan} from “{from}”.'),
  planStage: z.string().default('“{stage}” of “{concept}”'),
  planConcept: z.string().default('“{concept}”, no stage yet'),
  notTemporary: z.string().default('No longer temporary.'),
  temporaryUntil: z.string().default('Temporary, removed in “{stage}”.'),
  temporaryOpen: z.string().default('Temporary, its end is not decided.'),
  nothingChanges: z.string().default('Nothing changes.'),
  aNewConcept: z.string().default('a new concept “{name}”'),
  existingConcept: z.string().default('“{name}”'),
  afterConcept: z.string().default('After: in {concept}, no stage yet.'),
  afterNewStage: z.string().default('After: a new stage “{stage}” at the end of {concept}.'),
  afterStage: z.string().default('After: “{stage}” of {concept}.'),
  remove: z.string().default('Remove from the plan'),
  submit: z.string().default('Plan'),
  createSwitch: z.string().default('Create {kind}'),
  pending: z.string().default('Saving…'),
  cancel: z.string().default('Cancel'),
  switchable: z.string().default('Also make this area switchable'),
  switchLead: z.string().default('With its own {kind}, the concept can show or hide this area in every view at once, not only on these paths.'),
  switchName: z.string().default('{kind} name'),
  switchNew: z.string().default('A new {kind} “{name}” ({id}) is created, on by default, and becomes the condition of the first step.'),
  switchReused: z.string().default('The first step already has the {kind} “{name}”; it is used and nothing new is created.'),
  switchJoined: z.string().default('Already used inside the area, joining too: {items}.'),
  switchMoves: z.string().default('Leaving another concept: {items}.'),
  switchMoveItem: z.string().default('“{name}” from “{concept}”'),
  switchNested: z.string().default('Hiding this concept also hides: {items}.'),
});

export const StepDialogLabelsSchema = z.object({
  kind: z.string().default('Kind'),
  submit: z.string().default('Add'),
  pending: z.string().default('Adding…'),
  cancel: z.string().default('Cancel'),
});

export const TransitionDialogLabelsSchema = z.object({
  lead: z.string().default('From “{label}”. Pick where it leads; a target without an anchor gets one.'),
  search: z.string().default('Search the screen map'),
  targets: z.string().default('Targets'),
  getsAnchor: z.string().default('gets an anchor'),
  empty: z.string().default('Nothing matches.'),
  submit: z.string().default('Add transition'),
  pending: z.string().default('Adding…'),
  cancel: z.string().default('Cancel'),
});

export type PlanDialogLabels = z.infer<typeof PlanDialogLabelsSchema>;

export type StepDialogLabels = z.infer<typeof StepDialogLabelsSchema>;

export type TransitionDialogLabels = z.infer<typeof TransitionDialogLabelsSchema>;

const PLACEHOLDER = /\{(\w+)\}/g;

export const fillLabel = (template: string, values: Record<string, string | number>) =>
  template.replace(PLACEHOLDER, (match, key: string) => (key in values ? String(values[key]) : match));
