import type { Bundle, FieldDef } from '@core/model';
import { defAtPath } from '@core/data';
import { render, resolvePath, type TemplateScope } from '@core/template';
import type { DocBlock, DocFiltersBlock, DocLinkConfig, DocTemplate } from '@core/views';
import { resolveItems } from './doc-scope';

export type DocRuntime = {
  text: (source: DocTemplate, scope: TemplateScope) => string;
  value: (scope: TemplateScope, path: string) => unknown;
  fieldDef: (scope: TemplateScope, path: string) => FieldDef | undefined;
  items: (scope: TemplateScope, path: string) => TemplateScope[];
  isFilled: (scope: TemplateScope, path: string) => boolean;
  link: DocLinkConfig | null;
  isLinkTarget: (id: string) => boolean;
  onLink: (id: string) => void;
  filters: Record<string, DocFiltersBlock>;
  filterValue: (filterId: string) => string;
  onFilter: (filterId: string, value: string) => void;
};

type CreateDocRuntimeParams = {
  bundle: Bundle;
  isOn: (item: unknown) => boolean;
  blocks: DocBlock[];
  link: DocLinkConfig | null;
  linkTargets: Set<string>;
  viewState: Record<string, unknown>;
  onLink: (id: string) => void;
  onFilter: (filterId: string, value: string) => void;
};

const collectFilters = (blocks: DocBlock[]): Record<string, DocFiltersBlock> => {
  const flat = blocks.flatMap((block) => (block.type === 'section' ? block.blocks : [block]));
  return Object.fromEntries(flat.filter((block) => block.type === 'filters').map((block) => [block.id, block]));
};

export const createDocRuntime = ({ bundle, isOn, blocks, link, linkTargets, viewState, onLink, onFilter }: CreateDocRuntimeParams): DocRuntime => {
  const filters = collectFilters(blocks);
  const items = (scope: TemplateScope, path: string) => resolveItems(bundle, scope, path).filter((item) => isOn(item.value));
  const value = (scope: TemplateScope, path: string) => resolvePath(bundle, scope, path);
  return {
    text: (source, scope) => render(source, { bundle, scope }),
    value,
    fieldDef: (scope, path) => defAtPath(scope.def, path),
    items,
    isFilled: (scope, path) => {
      const found = value(scope, path);
      if (Array.isArray(found)) return items(scope, path).length > 0;
      return found != null && found !== '';
    },
    link,
    isLinkTarget: (id) => linkTargets.has(id),
    onLink,
    filters,
    filterValue: (filterId) => {
      const stored = viewState[filterId];
      return typeof stored === 'string' && stored ? stored : (filters[filterId]?.options[0]?.value ?? '');
    },
    onFilter,
  };
};
