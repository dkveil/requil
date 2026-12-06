import type { ProjectIndex } from '@core/index';
import type { SwitchEngine, SwitchState } from '@core/switches';
import type {
  Bundle,
  ConceptPatch,
  CreateAreaConceptInput,
  CreateConceptInput,
  CreatedAreaConcept,
  CreateProjectInput,
  CreateViewInput,
  NewEntityRequest,
  EntityPatch,
  PlanAreaInput,
  PlannedArea,
  CreateTreeStepInput,
  CreatedTreeStep,
  Finding,
  LayoutState,
  Position,
  RegistryEntry,
  RegistryPayload,
  UiState,
} from '@core/model';
import type { LoadedPlugin, PluginRef } from '@shared/plugins';
import type { CreatedFromRepository, PackEntry, PackInstallInput, PackInstallResponse, PackPlan, RepoStatus } from '@core/model';

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export type ShellUi = Omit<UiState, 'switches' | 'defaultsRev'>;

export type DetailsTarget = { kind: string; id: string } | { special: string } | null;

export type NavigateTarget = { view?: string; kind: string; id: string };

export type PageTarget = { kind: string; id: string };

export type ConceptReveal = { conceptId: string; stageId: string | null; seq: number };

export type PendingFocus = { view: string; kind: string; id: string; seq: number };

export type SavedUiInput = Partial<UiState> & { positions?: Record<string, Position>; layout?: LayoutState };

export type RepoSnapshot = { projectId: string; status: RepoStatus };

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
  page: PageTarget | null;
  conceptReveal: ConceptReveal | null;
  viewEpoch: number;
  saveError: string | null;
  repo: RepoSnapshot | null;
};

export type ProjectActions = {
  loadRegistry: () => Promise<void>;
  openProject: (projectId: string) => Promise<void>;
  createProject: (input: CreateProjectInput) => Promise<RegistryEntry>;
  reloadProject: () => Promise<void>;
  setSwitch: (id: string, on: boolean) => void;
  setConceptOn: (conceptId: string, on: boolean) => void;
  setConceptStage: (conceptId: string, stageId: string | null) => void;
  setCurrentOnly: (isOn: boolean) => void;
  setStageFolded: (address: string, isFolded: boolean) => void;
  toggleLitStage: (address: string) => void;
  setLitStages: (addresses: string[]) => void;
  setActiveView: (viewId: string) => void;
  setUi: (patch: Partial<ShellUi>) => void;
  setViewState: (viewId: string, patch: Record<string, unknown>) => void;
  setPositions: (viewId: string, positions: Record<string, Position>) => void;
  replacePositions: (viewId: string, positions: Record<string, Position>) => void;
  patchEntity: (kind: string, id: string, patch: EntityPatch) => Promise<void>;
  createEntity: (kind: string, input: NewEntityRequest) => Promise<string>;
  deleteEntity: (kind: string, id: string, options?: { force?: boolean }) => Promise<void>;
  createTreeStep: (input: CreateTreeStepInput) => Promise<CreatedTreeStep>;
  createView: (input: CreateViewInput) => Promise<string>;
  renameView: (viewId: string, name: string) => Promise<void>;
  setViewTabGroup: (viewId: string, tabGroup: string | null) => Promise<void>;
  changeTabGroup: (tabGroup: string, to: string | null) => Promise<void>;
  duplicateView: (viewId: string) => Promise<string>;
  deleteView: (viewId: string) => Promise<void>;
  moveView: (viewId: string, offset: number) => Promise<void>;
  createConcept: (input: CreateConceptInput) => Promise<string>;
  createAreaConcept: (input: CreateAreaConceptInput) => Promise<CreatedAreaConcept>;
  planArea: (input: PlanAreaInput) => Promise<PlannedArea>;
  updateConcept: (conceptId: string, patch: ConceptPatch) => Promise<void>;
  deleteConcept: (conceptId: string) => Promise<void>;
  fetchConceptBrief: (conceptId: string, features: string[], stageId?: string) => Promise<string>;
  setDetails: (target: DetailsTarget) => void;
  openDetails: (target: DetailsTarget) => void;
  setHoveredSwitch: (id: string | null) => void;
  navigate: (target: NavigateTarget) => void;
  openPage: (target: PageTarget | null) => void;
  revealConcept: (conceptId: string, stageId: string | null) => void;
  consumeConceptReveal: (seq: number) => void;
  consumeFocus: (seq: number) => void;
  applySavedState: (saved: SavedUiInput) => void;
  loadRepoStatus: () => Promise<RepoStatus | null>;
  checkRepo: () => Promise<RepoStatus | null>;
  commitRepo: (message: string) => Promise<void>;
  pullRepo: () => Promise<void>;
  pushRepo: () => Promise<void>;
  createFromRepository: (url: string) => Promise<CreatedFromRepository>;
  fetchPacks: () => Promise<PackEntry[]>;
  planPack: (input: PackInstallInput) => Promise<PackPlan>;
  installPack: (input: PackInstallInput) => Promise<PackInstallResponse>;
};

export type ProjectStore = ProjectState & ProjectActions;
