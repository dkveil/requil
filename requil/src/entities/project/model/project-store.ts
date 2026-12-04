import { create } from 'zustand';
import { createConceptActions } from './concept-actions';
import { createEntityActions } from './entity-actions';
import { createLoadActions } from './load-actions';
import { createPackActions } from './pack-actions';
import type { ProjectState, ProjectStore } from './project-store.types';
import { createRepoActions } from './repo-actions';
import { EMPTY_SHELL_UI, EMPTY_SWITCH_STATE } from './shell-ui';
import { createUiActions } from './ui-actions';
import { createViewActions } from './view-actions';
import { flushUiSavesOnPageHide, onUiSaveError } from './ui-persistence';

const INITIAL_STATE: ProjectState = {
  registry: { projects: [], templates: [] },
  registryStatus: 'idle',
  registryError: null,
  projectId: null,
  status: 'idle',
  error: null,
  bundle: null,
  projectFindings: [],
  projectIndex: null,
  pluginRefs: [],
  plugins: [],
  pluginFindings: [],
  engine: null,
  selection: EMPTY_SWITCH_STATE,
  switchState: EMPTY_SWITCH_STATE,
  ui: EMPTY_SHELL_UI,
  layout: {},
  details: null,
  hoveredSwitch: null,
  pendingFocus: null,
  page: null,
  conceptReveal: null,
  viewEpoch: 0,
  saveError: null,
  repo: null,
};

export const useProjectStore = create<ProjectStore>()((set, get) => ({
  ...INITIAL_STATE,
  ...createLoadActions(set, get),
  ...createUiActions(set, get),
  ...createEntityActions(get),
  ...createViewActions(get),
  ...createConceptActions(get),
  ...createRepoActions(set, get),
  ...createPackActions(get),
}));

onUiSaveError((message) => useProjectStore.setState({ saveError: message }));
flushUiSavesOnPageHide();
