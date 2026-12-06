import { z } from '@shared/lib/zod-setup';

const StatusLabelsSchema = z
  .object({
    draft: z.string().default('draft'),
    accepted: z.string().default('accepted'),
    'in-progress': z.string().default('in progress'),
    done: z.string().default('done'),
  })
  .prefault({});

export const MapPanelLabelsSchema = z
  .object({
    title: z.string().default('Map'),
    collapse: z.string().default('Collapse the map panel'),
    currentState: z.string().default('Current state'),
    nothingBuilt: z.string().default('nothing built yet'),
    builtCount: z.string().default('{count} built'),
    only: z.string().default('Only'),
    onlyHint: z.string().default('Show only the current state and hide every concept'),
    onlyBuiltHint: z.string().default('Show only what is built, the state of the main branch, and hide every concept'),
    showAllHint: z.string().default('Show the concepts again'),
    nothingBuiltHint: z
      .string()
      .default('Nothing is built yet, so there is no current state to show. After a merge, ask your agent to map the code: the parts it finds get state: built with evidence.'),
    status: StatusLabelsSchema,
    on: z.string().default('On'),
    built: z.string().default('Built'),
    done: z.string().default('Done'),
    onHint: z.string().default('Switched on: {on} of {total} features'),
    builtHint: z.string().default('Built: {built} of {total} planned steps in the tree views'),
    doneHint: z.string().default('Done: all {total} planned steps are built'),
    groupHint: z.string().default('{group}: {on} of {total} switched on'),
    groupCountHint: z.string().default('{group}: {count}'),
    mapAfter: z.string().default('Map after stage'),
    mapAfterHint: z.string().default('Show the map as it is after the chosen stage; later stages and the features in no stage leave the map'),
    allStages: z.string().default('All stages'),
    afterStage: z.string().default('after stage {position}'),
    offMap: z.string().default('Not on the map after stage {position}'),
    notPlanned: z.string().default('Not planned'),
    showConcept: z.string().default('Show concept {concept} on the map'),
    conceptActions: z.string().default('Actions for concept {concept}'),
    stageActions: z.string().default('Actions for stage {stage}'),
    highlight: z.string().default('Highlight in the whole app'),
    lit: z.string().default('Highlighted'),
    clear: z.string().default('Clear highlight'),
    unlight: z.string().default('Stop highlighting {stage}'),
    copyBrief: z.string().default('Copy brief for agent'),
    preparing: z.string().default('Preparing brief…'),
    copied: z.string().default('Copied'),
    wholeConcept: z.string().default('Nothing is ticked, so it covers the whole concept'),
    ticked: z.string().default('Ticked features: {count}'),
    split: z.string().default('Split off ticked features…'),
    splitHint: z.string().default('Moves the ticked features ({count}) to a new concept'),
    nothingTicked: z.string().default('Tick the features to move first'),
    allTicked: z.string().default('Every feature is ticked, nothing would stay here'),
    planStages: z.string().default('Plan stages…'),
    planStagesHint: z.string().default('Divide the concept into stages of work'),
    stagesPlanned: z.string().default('Stages planned: {count}'),
    rename: z.string().default('Rename…'),
    statusHeading: z.string().default('Status'),
    deleteConcept: z.string().default('Delete concept'),
    deleteConfirm: z.string().default('Delete “{concept}”? Click again to confirm'),
    stageBriefHint: z.string().default('Covers the features of this stage: {count}'),
    builtPrompt: z.string().default('Copy prompt: mark as built after merge'),
    builtPromptHint: z.string().default('For your coding agent: check each planned step in the code and mark what exists as built'),
    copyAddress: z.string().default('Copy address'),
    notInConcept: z.string().default('Not in a concept'),
    newConcept: z.string().default('New concept from ticked…'),
    newConceptBlocked: z.string().default('Tick the features to put into the new concept first'),
  })
  .prefault({});

export type MapPanelLabels = z.infer<typeof MapPanelLabelsSchema>;
