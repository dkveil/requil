import type { Bundle, ViewDef } from '@core/model';
import { z } from '@shared/lib/zod-setup';
import { describeIssues } from './describe-issues';

export const STAGES_VIEW_TYPE = 'stages';

const StageStatusLabelsSchema = z
  .object({
    draft: z.string().default('Draft'),
    accepted: z.string().default('Accepted'),
    'in-progress': z.string().default('In progress'),
    done: z.string().default('Done'),
  })
  .prefault({});

export const StagesLabelsSchema = z
  .object({
    concept: z.string().default('Concept'),
    status: StageStatusLabelsSchema,
    stagesOne: z.string().default('1 stage in order of work'),
    stagesMany: z.string().default('{count} stages in order of work'),
    planStages: z.string().default('Plan stages…'),
    noStages: z.string().default('No stages yet. Split the concept into stages to plan the work and keep its documentation here.'),
    noConcepts: z.string().default('This project has no concepts yet. Create one in the map panel, then plan it into stages.'),
    summary: z.string().default('Summary'),
    addSummary: z.string().default('Add a summary'),
    notes: z.string().default('Notes'),
    addNotes: z.string().default('Add notes: goals, decisions, open questions'),
    notesHint: z.string().default('Markdown and [[links]] work here. Ctrl+Enter saves, Escape cancels.'),
    edit: z.string().default('Edit'),
    editLabel: z.string().default('Edit {field}'),
    cancel: z.string().default('Cancel'),
    save: z.string().default('Save'),
    saving: z.string().default('Saving…'),
    copyAddress: z.string().default('Copy the stage address'),
    copied: z.string().default('Copied'),
    built: z.string().default('{built}/{total} built'),
    builtHint: z.string().default('{built} of {total} planned steps built across the tree views'),
    noSteps: z.string().default('No steps planned in a tree yet'),
    done: z.string().default('Done'),
    startsOne: z.string().default('1 temporary area starts here'),
    startsMany: z.string().default('{count} temporary areas start here'),
    endsOne: z.string().default('1 temporary area ends here'),
    endsMany: z.string().default('{count} temporary areas end here'),
    scope: z.string().default('Scope'),
    nothingPlanned: z.string().default('Nothing is planned into this stage yet. Plan an area from the row menu of a tree, or assign features with Plan stages.'),
    plannedAreas: z.string().default('Planned areas'),
    switches: z.string().default('Switches'),
    temporaryAreas: z.string().default('Temporary areas'),
    relatedDocuments: z.string().default('Related documents'),
    stepsOne: z.string().default('1 step · {built} built'),
    stepsMany: z.string().default('{count} steps · {built} built'),
    openArea: z.string().default('Open in the tree, focused on this area'),
    showInPanel: z.string().default('Show in the map panel'),
    stopGapUntil: z.string().default('built as a stop gap, leaves in {stage}'),
    stopGapOpen: z.string().default('built as a stop gap, end not decided'),
    removedHere: z.string().default('removed in this stage'),
    showAll: z.string().default('Show all {count}'),
    showFewer: z.string().default('Show fewer'),
    copyBrief: z.string().default('Copy brief for agent'),
    preparing: z.string().default('Preparing brief…'),
    builtPrompt: z.string().default('Copy prompt: mark as built after merge'),
    builtPromptHint: z.string().default('For your coding agent: check each planned step in the code and mark what exists as built'),
    showMapAfter: z.string().default('Show the map after this stage'),
  })
  .prefault({});

export type StagesLabels = z.infer<typeof StagesLabelsSchema>;

export const StagesViewConfigSchema = z.object({
  concepts: z.array(z.string().min(1)).min(1).optional(),
  labels: StagesLabelsSchema,
});

export type StagesViewConfig = z.infer<typeof StagesViewConfigSchema>;

export type ParsedStagesConfig = { config: StagesViewConfig; error: null } | { config: null; error: string };

const parsedViews = new WeakMap<ViewDef, ParsedStagesConfig>();

export const parseStagesViewConfig = (view: ViewDef): ParsedStagesConfig => {
  const cached = parsedViews.get(view);
  if (cached) return cached;
  const { id: _id, name: _name, type: _type, tabGroup: _tabGroup, ...rest } = view;
  const parsed = StagesViewConfigSchema.safeParse(rest);
  const result: ParsedStagesConfig = parsed.success ? { config: parsed.data, error: null } : { config: null, error: describeIssues(parsed.error.issues) };
  parsedViews.set(view, result);
  return result;
};

export const checkStagesView = (view: ViewDef, bundle?: Bundle): string | null => {
  const parsed = parseStagesViewConfig(view);
  if (parsed.error != null || !bundle) return parsed.error;
  const unknown = (parsed.config.concepts ?? []).filter((id) => !bundle.concepts.some((concept) => concept.id === id));
  return unknown.length ? `concepts: ${unknown.map((id) => `“${id}”`).join(', ')} is not a concept of the project.` : null;
};
