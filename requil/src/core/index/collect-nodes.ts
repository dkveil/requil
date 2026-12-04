import { embeddedId, isRecord } from '@core/data';
import type { Bundle } from '@core/model';

import { formatAddress } from './address';
import { compareText } from './compare-text';
import type { IndexNode } from './index.types';
import { virtualNodes } from './virtual-nodes';
import { walkObject } from './walk-data';

export const sortedKindIds = (bundle: Bundle) => Object.keys(bundle.kinds).sort(compareText);

const embeddedNodes = (bundle: Bundle, owner: IndexNode): IndexNode[] => {
  const fields = bundle.kinds[owner.kind]?.fields;
  if (!fields) return [];
  const found: IndexNode[] = [];
  walkObject(bundle, {
    field: ({ value, def, path }) => {
      if (def.type !== 'embed' || !isRecord(value)) return;
      const id = embeddedId(bundle, def.kind, value);
      if (!id) return;
      const node: IndexNode = { kind: def.kind, id, address: formatAddress(def.kind, id), data: value, file: owner.file, owner: owner.address, ownerPath: path };
      found.push(node, ...embeddedNodes(bundle, node));
    },
  }, owner.data, fields);
  return found;
};

export const collectNodes = (bundle: Bundle): IndexNode[] => {
  const base = sortedKindIds(bundle).flatMap((kind) =>
    (bundle.entities[kind] ?? []).map<IndexNode>((entity) => ({
      kind,
      id: entity.id,
      address: formatAddress(kind, entity.id),
      data: entity.data,
      file: entity.file,
      notes: entity.notes,
    })),
  );
  const embedded = base.flatMap((node) => embeddedNodes(bundle, node));
  return [...sortedKindIds(bundle).flatMap((kind) => [...base, ...embedded].filter((node) => node.kind === kind)), ...virtualNodes(bundle)];
};
