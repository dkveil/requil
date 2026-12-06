import { readPath } from '@core/data';
import type { EntityData, TreeStepParent } from '@core/model';
import type { TreeNode } from './build-tree-nodes';
import type { TreeModel } from './tree-model';

export type StepMode = 'below' | 'after' | 'root';

export type StepPlace = { mode: StepMode; kinds: string[]; parent?: TreeStepParent; parentRef?: { field: string; id: string }; orderAfter?: string; preset: EntityData; from: TreeNode | null };

const SINGLE_FIELD_TEMPLATE = /^\{([\w.]+)\}$/;

const parentFieldsOf = (model: TreeModel) => [model.config.parent ?? []].flat();

const acceptsChild = (model: TreeModel, parentKind: string, childKind: string) => {
  const field = model.config.children;
  const def = field ? model.bundle.kinds[parentKind]?.fields[field] : null;
  return def?.type === 'children' && def.kind === childKind;
};

const parentRefOf = (model: TreeModel, childKind: string) => parentFieldsOf(model).find((field) => model.bundle.kinds[childKind]?.fields[field]?.type === 'ref') ?? null;

const presetFrom = (model: TreeModel, node: TreeNode | null): EntityData => {
  const field = model.config.group?.field;
  const value = node && field ? readPath(node.data, field) : null;
  return field && value != null && value !== '' ? { [field]: value } : {};
};

const configKinds = (model: TreeModel) => model.config.kinds.map((entry) => entry.kind).filter((kind) => !!model.bundle.kinds[kind]);

const placeUnder = (model: TreeModel, parent: TreeNode, after: TreeNode | null, mode: StepMode, from: TreeNode): StepPlace | null => {
  if (!parent.entity) return null;
  const preset = presetFrom(model, from);
  if (model.config.children) {
    const kinds = configKinds(model).filter((kind) => acceptsChild(model, parent.kind, kind));
    if (!kinds.length) return null;
    const parentLink: TreeStepParent = { kind: parent.kind, id: parent.entity.id, field: model.config.children, ...(after?.entity ? { after: after.entity.id } : {}) };
    return { mode, kinds, parent: parentLink, preset, from };
  }
  const kinds = configKinds(model).filter((kind) => !!parentRefOf(model, kind));
  const field = kinds[0] ? parentRefOf(model, kinds[0]) : null;
  if (!field) return null;
  return { mode, kinds, parentRef: { field, id: parent.entity.id }, ...(after?.entity ? { orderAfter: after.entity.id } : {}), preset, from };
};

export const placeBelow = (model: TreeModel, node: TreeNode): StepPlace | null => placeUnder(model, node, null, 'below', node);

const parentNodeOf = (model: TreeModel, node: TreeNode) => {
  const [parentId] = model.ancestorsOf(node.id);
  return parentId ? (model.everyNode.find((item) => item.id === parentId) ?? null) : null;
};

export const placeAfter = (model: TreeModel, node: TreeNode): StepPlace | null => {
  if (!node.entity) return null;
  const parent = parentNodeOf(model, node);
  if (parent) return placeUnder(model, parent, node, 'after', node);
  return { mode: 'after', kinds: [node.kind], orderAfter: node.entity.id, preset: presetFrom(model, node), from: node };
};

export const placeRoot = (model: TreeModel): StepPlace | null => {
  const kinds = configKinds(model);
  const lastRoot = model.shownRoots.at(-1);
  if (!kinds.length) return null;
  return { mode: 'root', kinds, ...(lastRoot?.entity && lastRoot.kind === kinds[0] ? { orderAfter: lastRoot.entity.id } : {}), preset: {}, from: null };
};

export const indexFieldOf = (model: TreeModel, kind: string): string | null => {
  const source = model.config.kinds.find((entry) => entry.kind === kind)?.index ?? model.config.index.label;
  const text = typeof source === 'string' ? source : null;
  const field = text ? (SINGLE_FIELD_TEMPLATE.exec(text.trim())?.[1] ?? null) : null;
  return field && model.bundle.kinds[kind]?.fields[field] ? field : null;
};

export const canAddSteps = (model: TreeModel, node: TreeNode) => !!node.entity && !model.isRef(node);
