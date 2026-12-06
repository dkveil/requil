import type { Bundle, ConceptDef, EntityData } from './bundle.types';

export type RegistryEntry = { id: string; name: string; description?: string; path: string };

export type TemplateEntry = { id: string; name: string; description?: string };

export type RegistryPayload = { projects: RegistryEntry[]; templates: TemplateEntry[] };

export type Position = { x: number; y: number };

export type UiState = {
  switches: Record<string, boolean>;
  defaultsRev: number;
  activeView: string;
  panelOpen: boolean;
  openGroups: string[];
  conceptsOff: string[];
  conceptStages: Record<string, string>;
  currentOnly: boolean;
  foldedStages: string[];
  litStages: string[];
  views: Record<string, Record<string, unknown>>;
  panels: Record<string, Position>;
};

export type CreateConceptInput = { name: string; features: string[]; color?: string; group?: string; summary?: string };

export type ConceptPatch = Partial<Pick<ConceptDef, 'name' | 'status' | 'color' | 'group' | 'summary' | 'features' | 'stages'>>;

export type CreatedConcept = { id: string };

export type AreaNodeInput = { kind: string; id: string; when?: string };

export type CreateAreaConceptInput = {
  name: string;
  entry: AreaNodeInput;
  members: AreaNodeInput[];
  fields?: EntityData;
  concept?: string;
  conceptName?: string;
  stage?: string;
  newStage?: string;
};

export type CreatedAreaConcept = { id: string; switchId: string; stageId: string | null };

export type PlanAreaInput = {
  entry: { kind: string; id: string };
  name?: string;
  concept?: string;
  conceptName?: string;
  stage?: string;
  newStage?: string;
  remove?: boolean;
  temporary?: true | string | null;
};

export type TreeStepParent = { kind: string; id: string; field: string; after?: string };

export type TreeStepAnchor = { kind: string; id: string; field: string; value: string };

export type CreateTreeStepInput = { kind: string; id?: string; data: EntityData; parent?: TreeStepParent; orderAfter?: string; targetAnchor?: TreeStepAnchor };

export type CreatedTreeStep = { kind: string; id: string; written: string[] };

export type PlannedArea = { conceptId: string | null; stageId: string | null; plannedBy: string | null; written: string[] };

export type ConceptBrief = { text: string };

export type LayoutState = Record<string, { positions: Record<string, Position> }>;

export type ProjectPayload = {
  bundle: Bundle;
  ui: Partial<UiState>;
  layout: LayoutState;
  plugins: { id: string; url: string }[];
};

export type CreateProjectInput = {
  id: string;
  name: string;
  mode: 'empty' | 'template' | 'copy';
  source?: string;
};

export type CreateFromRepositoryInput = { mode: 'repository'; url: string };

export const STARTER_VIEW_TYPES = ['graph', 'tree', 'list', 'kanban', 'links', 'stages', 'doc', 'html'] as const;

export type StarterViewType = (typeof STARTER_VIEW_TYPES)[number];

export type EntityAddress = { kind: string; id: string };

export type CreateViewInput = { type: StarterViewType; name: string; kinds?: string[]; source?: EntityAddress; tabGroup?: string };

export type ViewPatch = { name?: string; tabGroup?: string | null };

export type TabGroupChange = { tabGroup: string; to: string | null };

export type CreatedView = { id: string };

export const PROJECT_CHANGED_EVENT = 'blueprint:changed';

export type NewEntityRequest = { id?: string; data: Record<string, unknown> };

export type CreatedEntity = { kind: string; id: string };
