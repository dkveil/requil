import { isCollection, isMap, isNode, isScalar, isSeq, parseDocument, type Document } from 'yaml';
import type { EntityPatch, KindDef, SectionDef } from '@core/model';
import { isRecord, splitPath } from '@core/data';
import { blockText, splitBody, type BodyBlock } from './body-blocks';
import { joinBodyFile, readBodyValue } from './body-field';
import { joinFile, splitFrontMatter } from './front-matter';
import { canMoveGroup, canWriteSection, groupSections, renderSection, sectionLeaf, sectionRoot, type SectionGroup } from './sections';
import { createYamlNode, YAML_WRITE_OPTIONS } from './yaml-style';
import { prefersTightFlow } from './yaml-flow-padding';

type SectionUpdates = Map<string, unknown>;

type PatchState = { document: Document; blocks: BodyBlock[]; kind: KindDef; updates: SectionUpdates };

const openDocument = (frontMatter: string | null): Document => {
  const document: Document = parseDocument(frontMatter ?? '');
  if (document.errors.length) throw new Error(`Frontmatter is not valid YAML: ${document.errors[0]?.message ?? ''}`);
  if (!isMap(document.contents)) document.contents = createYamlNode(document, {});
  return document;
};

const ensureCollectionPath = (document: Document, keys: string[]) => {
  for (let depth = 1; depth < keys.length; depth += 1) {
    const prefix = keys.slice(0, depth);
    if (!isCollection(document.getIn(prefix, true))) document.setIn(prefix, createYamlNode(document, {}));
  }
};

const isScalarValue = (value: unknown) => value == null || ['string', 'number', 'boolean'].includes(typeof value);

const setFrontValue = (document: Document, path: string, value: unknown) => {
  const keys = splitPath(path);
  ensureCollectionPath(document, keys);
  const current = document.getIn(keys, true);
  if (isScalar(current) && isScalarValue(value)) {
    current.value = value;
    return;
  }
  const node = createYamlNode(document, value);
  if (isNode(current) && isNode(node)) {
    node.comment = current.comment;
    node.commentBefore = current.commentBefore;
  }
  if (isSeq(current) && current.flow && isSeq(node)) node.flow = true;
  document.setIn(keys, node);
};

const blockIndex = (blocks: BodyBlock[], section: SectionDef) => blocks.findIndex((block) => block.heading === section.heading);

const removeBlock = (blocks: BodyBlock[], section: SectionDef) => {
  const index = blockIndex(blocks, section);
  if (index >= 0) blocks.splice(index, 1);
};

const toBlock = (section: SectionDef, value: unknown): BodyBlock => {
  const [, ...lines] = renderSection(section, value).split('\n');
  return { heading: section.heading, lines };
};

const insertIndex = (blocks: BodyBlock[], kind: KindDef, section: SectionDef) => {
  const root = sectionRoot(section);
  const siblings = new Set((kind.sections ?? []).filter((item) => sectionRoot(item) === root).map((item) => item.heading));
  const lastSibling = blocks.reduce((found, block, index) => (block.heading != null && siblings.has(block.heading) ? index : found), -1);
  return lastSibling >= 0 ? lastSibling + 1 : blocks.length;
};

const markPlaceholder = (document: Document, section: SectionDef) => {
  const root = sectionRoot(section);
  const leaf = sectionLeaf(section);
  const current = document.get(root, true);
  if (current == null) return;
  if (!leaf) {
    document.set(root, null);
    return;
  }
  if (!isMap(current)) return;
  current.delete(leaf);
  if (!current.items.length) document.set(root, null);
};

const writeSection = ({ document, blocks, kind }: PatchState, section: SectionDef, value: unknown) => {
  if (value == null) {
    removeBlock(blocks, section);
    return;
  }
  const block = toBlock(section, value);
  const index = blockIndex(blocks, section);
  if (index >= 0) blocks[index] = block;
  else blocks.splice(insertIndex(blocks, kind, section), 0, block);
  markPlaceholder(document, section);
};

const dropEmptyPlaceholders = ({ document, blocks, kind }: PatchState) => {
  const headings = new Set(blocks.map((block) => block.heading));
  for (const group of groupSections(kind)) {
    const hasBlock = group.sections.some((section) => headings.has(section.heading));
    if (!hasBlock && document.has(group.root) && document.get(group.root) == null) document.delete(group.root);
  }
};

const setGroup = (state: PatchState, group: SectionGroup, value: unknown) => {
  if (canMoveGroup(group, value)) {
    for (const section of group.sections) {
      const leaf = sectionLeaf(section);
      const item = leaf && isRecord(value) ? value[leaf] : value;
      state.updates.set(section.field, item ?? null);
    }
    return;
  }
  for (const section of group.sections) removeBlock(state.blocks, section);
  setFrontValue(state.document, group.root, value);
};

const applySet = (state: PatchState, path: string, value: unknown) => {
  const sections = state.kind.sections ?? [];
  const section = sections.find((item) => item.field === path);
  if (section && canWriteSection(section, value)) {
    state.updates.set(path, value);
    return;
  }
  const group = groupSections(state.kind).find((item) => item.root === path);
  if (group) {
    setGroup(state, group, value);
    return;
  }
  if (section) removeBlock(state.blocks, section);
  setFrontValue(state.document, path, value);
};

const deleteFrontValue = (document: Document, section: SectionDef) => {
  const keys = splitPath(section.field);
  if (!document.hasIn(keys)) return;
  document.deleteIn(keys);
  const root = sectionRoot(section);
  const parent = document.get(root, true);
  if (sectionLeaf(section) && isMap(parent) && !parent.items.length) document.set(root, null);
};

const applyUnset = (state: PatchState, path: string) => {
  const sections = state.kind.sections ?? [];
  const section = sections.find((item) => item.field === path);
  if (section) {
    deleteFrontValue(state.document, section);
    state.updates.set(path, null);
    return;
  }
  const group = groupSections(state.kind).find((item) => item.root === path);
  if (group) for (const item of group.sections) removeBlock(state.blocks, item);
  state.document.deleteIn(splitPath(path));
};

const writeOptionsFor = (frontMatter: string) => ({ ...YAML_WRITE_OPTIONS, flowCollectionPadding: !prefersTightFlow(frontMatter) });

const patchBodyKind = (frontMatter: string | null, body: string, field: string, patch: EntityPatch) => {
  const document = openDocument(frontMatter);
  const front = document.get(field);
  let value = readBodyValue(body) || (typeof front === 'string' ? front : '');
  for (const [path, next] of Object.entries(patch.set ?? {})) {
    if (path === field && (typeof next === 'string' || next == null)) value = next ?? '';
    else setFrontValue(document, path, next);
  }
  for (const path of patch.unset ?? []) {
    if (path === field) value = '';
    else document.deleteIn(splitPath(path));
  }
  if (document.has(field)) document.delete(field);
  return joinBodyFile(document.toString(writeOptionsFor(frontMatter ?? '')), value);
};

export const patchEntityFile = (text: string, kind: KindDef, patch: EntityPatch) => {
  const { frontMatter, body } = splitFrontMatter(text);
  if (kind.body) return patchBodyKind(frontMatter, body, kind.body, patch);
  const state: PatchState = { document: openDocument(frontMatter), blocks: splitBody(body), kind, updates: new Map() };
  for (const [path, value] of Object.entries(patch.set ?? {})) applySet(state, path, value);
  for (const path of patch.unset ?? []) applyUnset(state, path);
  for (const [path, value] of Object.entries(patch.sections ?? {})) state.updates.set(path, value);
  const sections = new Map((kind.sections ?? []).map((section) => [section.field, section]));
  for (const [path, value] of state.updates) {
    const section = sections.get(path);
    if (!section) throw new Error(`Kind ${kind.id} has no section for field ${path}`);
    writeSection(state, section, value);
  }
  dropEmptyPlaceholders(state);
  return joinFile(state.document.toString(writeOptionsFor(frontMatter ?? '')), state.blocks.map(blockText));
};
