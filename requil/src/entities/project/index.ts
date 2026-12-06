export {
  useBundle,
  useEffectiveEntities,
  useFindings,
  useIsOn,
  usePlugins,
  useProjectIndex,
  useProjectError,
  useProjectId,
  useProjectStatus,
  useRegistry,
  useRenderer,
  useSelection,
  useSwitchEngine,
  useSwitchState,
} from './hooks/use-project-data';
export { useProjectActions } from './hooks/use-project-actions';
export { useRepoInfo } from './hooks/use-repo-info';
export { useLitFeatures, useLitStages, useStageHighlight } from './hooks/use-stage-highlight';
export {
  useActiveView,
  useActiveViewId,
  useConceptReveal,
  useDetails,
  useHoveredSwitch,
  usePage,
  usePanelPosition,
  usePendingFocus,
  usePositions,
  useShellUi,
  useViewEpoch,
  useViewState,
} from './hooks/use-shell-state';
export { useProjectStore } from './model/project-store';
export { reportSaveError } from './model/report-save-error';
export type {
  ConceptReveal,
  DetailsTarget,
  LoadStatus,
  NavigateTarget,
  PageTarget,
  PendingFocus,
  ProjectActions,
  ProjectState,
  ProjectStore,
  SavedUiInput,
  ShellUi,
} from './model/project-store.types';
export { toUiState } from './model/shell-ui';
export { findViewForKind, setViewKindMatcher, type ViewKindContext, type ViewKindMatcher } from './model/resolve-navigate-view';
