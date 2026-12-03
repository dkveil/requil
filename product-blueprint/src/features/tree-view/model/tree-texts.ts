import type { Bundle } from '@core/model';
import { childDef, entityScope, itemDef, kindObjectDef, render, type TemplateScope, type TemplateSource } from '@core/template';
import type { TreeViewConfig } from '@core/views/tree-view.schema';
import type { TreeNode } from './build-tree-nodes';
import { readText } from './read-value';

type TreeTextsParams = { bundle: Bundle; config: TreeViewConfig };

type NodeTemplate = 'title' | 'text' | 'caption' | 'index';

export type TreeTexts = ReturnType<typeof createTreeTexts>;

const memoize = (read: (node: TreeNode) => string) => {
  const cache = new WeakMap<TreeNode, string>();
  return (node: TreeNode) => {
    const known = cache.get(node);
    if (known != null) return known;
    const value = read(node);
    cache.set(node, value);
    return value;
  };
};

export const createTreeTexts = ({ bundle, config }: TreeTextsParams) => {
  const nodeScope = (node: TreeNode): TemplateScope => {
    const vars = { kind: node.kind, kindName: bundle.kinds[node.kind]?.name ?? node.kind };
    const base = node.entity ? entityScope(bundle, node.entity) : { value: node.data, def: kindObjectDef(bundle, node.kind) };
    return { ...base, vars };
  };

  const itemScope = (parent: TemplateScope, list: string, item: unknown): TemplateScope => ({
    value: item,
    def: itemDef(childDef(parent.def, list)),
    parent,
  });

  const renderText = (source: TemplateSource, scope: TemplateScope) => render(source, { bundle, scope });

  const renderNode = (source: TemplateSource | undefined) =>
    memoize((node) => (source == null ? '' : renderText(source, nodeScope(node))));

  const defaults: Record<NodeTemplate, TemplateSource | undefined> = {
    title: config.title,
    text: config.text,
    caption: config.caption,
    index: config.index.label,
  };

  const nodeTemplate = (key: NodeTemplate) => {
    const fallback = renderNode(defaults[key]);
    const byKind = new Map(config.kinds.map((entry) => [entry.kind, entry[key] == null ? fallback : renderNode(entry[key])]));
    return (node: TreeNode) => (byKind.get(node.kind) ?? fallback)(node);
  };

  const captionKinds = new Set(config.kinds.filter((entry) => entry.caption != null).map((entry) => entry.kind));
  const hasCaption = (node: TreeNode) => config.caption != null || captionKinds.has(node.kind);

  const field = (path: string | undefined) => (node: TreeNode) => (path ? readText(node.data, path) : '');

  return {
    nodeScope,
    itemScope,
    renderText,
    title: nodeTemplate('title'),
    text: nodeTemplate('text'),
    caption: nodeTemplate('caption'),
    hasCaption,
    edgeLabel: renderNode(config.edgeLabel),
    heading: renderNode(config.heading),
    indexLabel: nodeTemplate('index'),
    variantOf: field(config.variant?.field),
    anchorOf: field(config.anchors?.field),
    gotoOf: field(config.anchors?.goto),
  };
};
