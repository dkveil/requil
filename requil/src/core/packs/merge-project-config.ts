import { isMap, isSeq, parseDocument, type Document } from 'yaml';
import type { ProjectPack } from '@core/model';
import { prefersFlowPadding } from '@core/format';

export type ProjectConfigAdditions = { views: string[]; existingViews: string[]; plugins: string[]; packs: ProjectPack[] };

const appendToList = (document: Document, key: string, values: string[], fallback: string[]) => {
  if (!values.length) return;
  const node = document.get(key, true);
  if (isSeq(node)) {
    for (const value of values) node.items.push(document.createNode(value));
    return;
  }
  const created = document.createNode([...fallback, ...values]);
  if (isSeq(created)) created.flow = true;
  document.set(key, created);
};

const recordPack = (document: Document, pack: ProjectPack) => {
  const node = document.get('packs', true);
  if (!isSeq(node)) {
    document.set('packs', document.createNode([pack]));
    return;
  }
  const existing = node.items.find((item) => isMap(item) && item.get('id') === pack.id);
  if (isMap(existing)) existing.set('version', pack.version);
  else node.items.push(document.createNode(pack));
};

export const mergeProjectConfig = (text: string, { views, existingViews, plugins, packs }: ProjectConfigAdditions) => {
  const document = parseDocument(text);
  appendToList(document, 'views', views, existingViews);
  appendToList(document, 'plugins', plugins, []);
  for (const pack of packs) recordPack(document, pack);
  return document.toString({ flowCollectionPadding: prefersFlowPadding(text), lineWidth: 0 });
};
