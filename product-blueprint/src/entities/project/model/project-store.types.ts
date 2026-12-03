import type { ProjectIndex } from '@core/index';
import type { SwitchEngine, SwitchState } from '@core/switches';
import type {
  Bundle,
  ConceptPatch,
  CreateConceptInput,
  CreateProjectInput,
  CreateViewInput,
  EntityData,
  EntityPatch,
  Finding,
  LayoutState,
  Position,
  RegistryEntry,
  RegistryPayload,
  UiState,
} from '@core/model';
import type { LoadedPlugin, PluginRef } from '@shared/plugins';

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export type ShellUi = Omit<UiState, 'switches' | 'defaultsRev'>;

export type DetailsTarget = { kind: string; id: string } | { special: string } | null;

export type NavigateTarget = { view?: string; kind: string; id: string };

export type PendingFocus = { view: string; kind: string; id: string; seq: number };

export type SavedUiInput = Partial<UiState> & { positions?: Record<string, Position>; layout?: LayoutState };

export type ProjectState = {
  registry: RegistryPayload;
  registryStatus: LoadStatus;
  registryError: string | null;
  projectId: string | null;
  status: LoadStatus;
  error: string | null;
  bundle: Bundle | null;
  projectFindings: Finding[];
  projectIndex: ProjectIndex | null;
  pluginRefs: PluginRef[];
  plugins: LoadedPlugin[];
  pluginFindings: Finding[];
  engine: SwitchEngine | null;
  selection: SwitchState;
  switchState: SwitchState;
  ui: ShellUi;
  layout: LayoutState;
  details: DetailsTarget;
  hoveredSwitch: string | null;
  pendingFocus: PendingFocus | null;
  viewEpoch: number;
  saveError: string | null;
};

export type ProjectActions = {
  loadRegistry: () => Promise<void>;
  openProject: (projectId: string) => Promise<void>;
  createProject: (input: CreateProjectInput) => Promise<RegistryEntry>;
  reloadProject: () => Promise<void>;
  setSwitch: (id: string, on: boolean) => void;
  setConceptOn: (conceptId: string, on: boolean) => void;
  setActiveView: (viewId: string) => void;
  setUi: (patch: Partial<ShellUi>) => void;
  setViewState: (viewId: string, patch: Record<string, unknown>) => void;
  setPositions: (viewId: string, positions: Record<string, Position>) => void;
  replacePositions: (viewId: string, positions: Record<string, Position>) => void;
  patchEntity: (kind: string, id: string, patch: EntityPatch) => Promise<void>;
  createEntity: (kind: string, id: string, data: EntityData) => Promise<void>;
  deleteEntity: (kind: string, id: string) => Promise<void>;
  createView: (input: CreateViewInput) => Promise<string>;
  renameView: (viewId: string, name: string) => Promise<void>;
  duplicateView: (viewId: string) => Promise<string>;
  deleteView: (viewId: string) => Promise<void>;
  moveView: (viewId: string, offset: number) => Promise<void>;
  createConcept: (input: CreateConceptInput) => Promise<string>;
  updateConcept: (conceptId: string, patch: ConceptPatch) => Promise<void>;
  deleteConcept: (conceptId: string) => Promise<void>;
  fetchConceptBrief: (conceptId: string, features: string[]) => Promise<string>;
  setDetails: (target: DetailsTarget) => void;
  openDetails: (target: DetailsTarget) => void;
  setHoveredSwitch: (id: string | null) => void;
  navigate: (target: NavigateTarget) => void;
  consumeFocus: (seq: number) => void;
  applySavedState: (saved: SavedUiInput) => void;
};

export type ProjectStore = ProjectState & ProjectActions;
