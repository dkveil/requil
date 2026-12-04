import { Document, isMap, isScalar, parseDocument } from 'yaml';
import { prefersFlowPadding } from '@core/format';

export type MergedDetails = { text: string; kinds: string[] };

const KINDS_KEY = 'kinds';

const kindsMapOf = (document: Document) => {
  const node = document.get(KINDS_KEY, true);
  if (isMap(node)) return node;
  document.set(KINDS_KEY, document.createNode({}));
  const created = document.get(KINDS_KEY, true);
  return isMap(created) ? created : null;
};

export const mergeDetails = (projectText: string | null, packText: string, kinds: string[]): MergedDetails => {
  const source = parseDocument(packText).get(KINDS_KEY, true);
  if (!isMap(source)) return { text: projectText ?? '', kinds: [] };
  const offered = source.items.map((pair) => String(isScalar(pair.key) ? pair.key.value : pair.key));
  if (projectText == null && offered.every((kind) => kinds.includes(kind))) return { text: packText, kinds: offered };
  const document = projectText == null ? new Document({}) : parseDocument(projectText);
  const target = kindsMapOf(document);
  if (!target) return { text: projectText ?? '', kinds: [] };
  const merged = kinds.filter((kind) => source.has(kind) && !target.has(kind));
  for (const kind of merged) target.set(kind, source.get(kind, true));
  return { text: document.toString({ flowCollectionPadding: prefersFlowPadding(projectText ?? packText), lineWidth: 0 }), kinds: merged };
};
