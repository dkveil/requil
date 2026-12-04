import { VIRTUAL_KIND_LABELS } from '@core/data';
import { baseAddress, parseAddress, parseWikilinks, resolveIndexLink, type ProjectIndex } from '@core/index';

import { addressTitle } from './relation-groups';

export type LinkPreviewModel = { kind: string; title: string; summary: string };

const plainText = (index: ProjectIndex, text: string) => {
  let result = '';
  let cursor = 0;
  for (const link of parseWikilinks(text)) {
    const resolved = resolveIndexLink(index, link.target);
    const title = resolved.status === 'found' ? addressTitle(index.bundle, index, baseAddress(resolved.address)) : link.target;
    result += text.slice(cursor, link.start) + (link.label || title);
    cursor = link.end;
  }
  return result + text.slice(cursor);
};

export const buildLinkPreview = (index: ProjectIndex, address: string): LinkPreviewModel | null => {
  const base = baseAddress(address);
  const entity = index.byAddress.get(base);
  if (!entity) return null;
  const { kind } = parseAddress(base);
  const kindDef = kind ? index.bundle.kinds[kind] : null;
  const kindLabel = kindDef?.name ?? VIRTUAL_KIND_LABELS[kind ?? '']?.name ?? kind ?? '';
  const { item } = parseAddress(address);
  const title = addressTitle(index.bundle, index, base);
  return { kind: item ? `${kindLabel} · ${item}` : kindLabel, title, summary: plainText(index, entity.summary) };
};
