export { loadProject } from './load-project';
export { readProjectFiles } from './read-project-files';
export { patchEntity, createEntity, deleteEntity, entityFileOf, hasEntity, hasKind, orderFileOf } from './entity-files';
export {
  indexProject,
  loadIndexedProject,
  sourceFingerprint,
  staleAgentDocs,
  writeAgentDocs,
  writeAgentDocsFor,
  writeIndexedDocs,
  type AgentDocsPaths,
  type IndexedProject,
} from './agent-docs-files';
export { replaceEntities, type ReplaceEntitiesParams, type ReplaceEntitiesResult } from './replace-entities';
export { readKind } from './kind-file';
export { changeTabGroup, createView, deleteView, duplicateView, setViewOrder, updateView, type ViewWriteResult } from './view-files';
export { createConcept, deleteConcept, updateConcept, type ConceptWriteResult } from './concept-files';
