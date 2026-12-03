import type { Bundle, EnumValue } from '@core/model';
import { entityScope } from '@core/template';
import type { TreeViewConfig } from '@core/views/tree-view.schema';
import type { TreeNode } from './build-tree-nodes';
import { readItems, readText } from './read-value';
import type { TreeTexts } from './tree-texts';

export type GroupInfo = { id: string; name: string; color: string; isOwn: boolean };

export type VariantLegendEntry = { value: string; label: string };

type TreeGroupsParams = {
  bundle: Bundle;
  config: TreeViewConfig;
  texts: TreeTexts;
  isOn: (item: unknown) => boolean;
  isRef: (node: TreeNode) => boolean;
};

export type TreeGroups = ReturnType<typeof createTreeGroups>;

const OWNER_BY_ID = '{id}';

const variantValues = (bundle: Bundle, config: TreeViewConfig): EnumValue[] => {
  const field = config.variant?.field;
  if (!field) return [];
  for (const { kind } of config.kinds) {
    const def = bundle.kinds[kind]?.fields[field];
    if (def?.type === 'enum') return def.values;
  }
  return [];
};

const readGroups = (bundle: Bundle, config: TreeViewConfig, texts: TreeTexts): GroupInfo[] => {
  const { group } = config;
  if (!group) return [];
  return (bundle.entities[group.kind] ?? []).map((entity) => {
    const scope = entityScope(bundle, entity);
    const owner = texts.renderText(group.owner ?? OWNER_BY_ID, scope);
    return {
      id: entity.id,
      name: texts.renderText(group.name, scope),
      color: group.color ? texts.renderText(group.color, scope) : '',
      isOwn: !!group.own && owner === group.own,
    };
  });
};

export const createTreeGroups = ({ bundle, config, texts, isOn, isRef }: TreeGroupsParams) => {
  const groups = readGroups(bundle, config, texts);
  const groupById = new Map(groups.map((group) => [group.id, group]));
  const ownColor = groups.find((group) => group.isOwn)?.color ?? '';
  const hasOwn = !!config.group?.own;
  const groupOf = (id: string): GroupInfo => groupById.get(id) ?? { id, name: id, color: '', isOwn: false };
  const groupIdOf = (node: TreeNode) => (config.group ? readText(node.data, config.group.field) : '');
  const nodeGroup = (node: TreeNode) => groupOf(groupIdOf(node));
  const isOutside = (node: TreeNode) => hasOwn && !isRef(node) && !nodeGroup(node).isOwn;
  const nodeColor = (node: TreeNode) => (isRef(node) ? ownColor : nodeGroup(node).color);

  const touchedGroups = (node: TreeNode) => {
    const ids = config.touches.flatMap((touch) =>
      readItems(node.data, touch.list)
        .filter(isOn)
        .map((item) => readText(item, touch.group)),
    );
    const own = isRef(node) ? '' : groupIdOf(node);
    return [...new Set(ids)].filter((id) => id !== own).map(groupOf);
  };

  const variantLegend: VariantLegendEntry[] = variantValues(bundle, config).map((item) => ({ value: item.value, label: item.label ?? item.value }));
  const variantLabel = (value: string) => variantLegend.find((item) => item.value === value)?.label ?? value;

  return { groups, groupOf, groupIdOf, nodeGroup, isOutside, nodeColor, touchedGroups, variantLegend, variantLabel };
};
