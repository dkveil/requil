import { isUiFileKind, type UiFileKind } from '@server/ui-state';
import { isRepoAction, type RepoAction } from './repo-handlers';

export type ApiRoute =
  | { name: 'registry' }
  | { name: 'projects' }
  | { name: 'packs' }
  | { name: 'project'; projectId: string }
  | { name: 'project-packs'; projectId: string }
  | { name: 'ui-file'; projectId: string; file: UiFileKind }
  | { name: 'entities'; projectId: string; kind: string }
  | { name: 'entity'; projectId: string; kind: string; entityId: string }
  | { name: 'views'; projectId: string }
  | { name: 'view'; projectId: string; viewId: string }
  | { name: 'concepts'; projectId: string }
  | { name: 'concepts-from-area'; projectId: string }
  | { name: 'area-plan'; projectId: string }
  | { name: 'tree-steps'; projectId: string }
  | { name: 'concept'; projectId: string; conceptId: string }
  | { name: 'concept-brief'; projectId: string; conceptId: string }
  | { name: 'repo'; projectId: string }
  | { name: 'repo-action'; projectId: string; action: RepoAction }
  | { name: 'unknown' };

const CONCEPT_BRIEF_SEGMENT = 'brief';
const CONCEPTS_FROM_AREA_SECTION = 'concepts-from-area';
const AREA_PLAN_SECTION = 'area-plan';
const TREE_STEPS_SECTION = 'tree-steps';

const decodeSegments = (pathname: string) =>
  pathname
    .split('/')
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));

export const parseApiRoute = (pathname: string): ApiRoute => {
  const [prefix, resource, projectId, section, first, second, ...rest] = decodeSegments(pathname);
  if (prefix !== 'api' || rest.length) return { name: 'unknown' };
  if (resource === 'registry' && !projectId) return { name: 'registry' };
  if (resource === 'packs' && !projectId) return { name: 'packs' };
  if (resource !== 'projects') return { name: 'unknown' };
  if (!projectId) return { name: 'projects' };
  if (!section) return { name: 'project', projectId };
  if (section === 'packs' && !first) return { name: 'project-packs', projectId };
  if (section === 'ui' && first && !second && isUiFileKind(first)) return { name: 'ui-file', projectId, file: first };
  if (section === 'entities' && first && !second) return { name: 'entities', projectId, kind: first };
  if (section === 'entities' && first && second) return { name: 'entity', projectId, kind: first, entityId: second };
  if (section === 'views' && !first) return { name: 'views', projectId };
  if (section === 'views' && first && !second) return { name: 'view', projectId, viewId: first };
  if (section === 'concepts' && !first) return { name: 'concepts', projectId };
  if (section === CONCEPTS_FROM_AREA_SECTION && !first) return { name: 'concepts-from-area', projectId };
  if (section === AREA_PLAN_SECTION && !first) return { name: 'area-plan', projectId };
  if (section === TREE_STEPS_SECTION && !first) return { name: 'tree-steps', projectId };
  if (section === 'concepts' && first && !second) return { name: 'concept', projectId, conceptId: first };
  if (section === 'concepts' && first && second === CONCEPT_BRIEF_SEGMENT) return { name: 'concept-brief', projectId, conceptId: first };
  if (section === 'repo' && !first) return { name: 'repo', projectId };
  if (section === 'repo' && first && !second && isRepoAction(first)) return { name: 'repo-action', projectId, action: first };
  return { name: 'unknown' };
};
