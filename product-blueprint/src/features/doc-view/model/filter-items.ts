import type { TemplateScope } from '@core/template';
import type { DocFiltersBlock } from '@core/views';
import type { DocRuntime } from './doc-runtime';

export const countMatching = (runtime: DocRuntime, items: TemplateScope[], filter: DocFiltersBlock, value: string, isAll: boolean) =>
  isAll ? items.length : items.filter((item) => runtime.value(item, filter.field) === value).length;

export const applyFilter = (runtime: DocRuntime, items: TemplateScope[], filterId: string | undefined): TemplateScope[] => {
  const filter = filterId ? runtime.filters[filterId] : undefined;
  if (!filterId || !filter) return items;
  const value = runtime.filterValue(filterId);
  if (filter.options.find((option) => option.value === value)?.all) return items;
  return items.filter((item) => runtime.value(item, filter.field) === value);
};
