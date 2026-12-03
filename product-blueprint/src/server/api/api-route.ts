import { isUiFileKind, type UiFileKind } from '@server/ui-state';

export type ApiRoute =
  | { name: 'registry' }
  | { name: 'projects' }
  | { name: 'project'; projectId: string }
  | { name: 'ui-file'; projectId: string; file: UiFileKind }
  | { name: 'entity'; projectId: string; kind: string; entityId: string }
  | { name: 'views'; projectId: string }
  | { name: 'view'; projectId: string; viewId: string }
  | { name: 'unknown' };

const decodeSegments = (pathname: string) =>
  pathname
    .split('/')
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));

export const parseApiRoute = (pathname: string): ApiRoute => {
  const [prefix, resource, projectId, section, first, second, ...rest] = decodeSegments(pathname);
  if (prefix !== 'api' || rest.length) return { name: 'unknown' };
  if (resource === 'registry' && !projectId) return { name: 'registry' };
  if (resource !== 'projects') return { name: 'unknown' };
  if (!projectId) return { name: 'projects' };
  if (!section) return { name: 'project', projectId };
  if (section === 'ui' && first && !second && isUiFileKind(first)) return { name: 'ui-file', projectId, file: first };
  if (section === 'entities' && first && second) return { name: 'entity', projectId, kind: first, entityId: second };
  if (section === 'views' && !first) return { name: 'views', projectId };
  if (section === 'views' && first && !second) return { name: 'view', projectId, viewId: first };
  return { name: 'unknown' };
};
