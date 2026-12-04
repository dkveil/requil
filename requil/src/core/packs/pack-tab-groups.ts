import { parse } from 'yaml';
import type { PackTabGroup } from '@core/model';
import { isRecord } from '@core/data';
import type { PackLayout, PackFiles } from './pack-layout';

const YAML_VIEW_PATTERN = /\.ya?ml$/;

const readTabGroup = (text: string | undefined): string | null => {
  if (text == null) return null;
  try {
    const parsed: unknown = parse(text);
    const group = isRecord(parsed) && typeof parsed.tabGroup === 'string' ? parsed.tabGroup.trim() : '';
    return group || null;
  } catch {
    return null;
  }
};

const viewGroup = (files: PackFiles, layout: PackLayout, viewId: string) => {
  const file = (layout.views.get(viewId) ?? []).find((path) => YAML_VIEW_PATTERN.test(path));
  return readTabGroup(file ? files[file] : undefined);
};

export const packTabGroups = (files: PackFiles, layout: PackLayout, viewIds: string[]): PackTabGroup[] => {
  const groups: PackTabGroup[] = [];
  for (const viewId of viewIds) {
    const name = viewGroup(files, layout, viewId);
    if (!name) continue;
    const group = groups.find((candidate) => candidate.name === name);
    if (group) group.views.push(viewId);
    else groups.push({ name, views: [viewId] });
  }
  return groups;
};
