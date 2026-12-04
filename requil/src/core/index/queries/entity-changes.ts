import { ENTITIES_DIR, ENTITY_EXTENSION } from '@core/bundle';

import type { ProjectIndex } from '../index.types';
import { matchesKind } from './query-kinds';

export type FileChange = { file: string; status: string; date: string; commit: string | null };

export type EntityChange = FileChange & { address: string; kind: string; summary: string };

const addressOfFile = (file: string) => {
  const [root, kind, name, ...rest] = file.split('/');
  if (root !== ENTITIES_DIR || !kind || !name || rest.length || !name.endsWith(ENTITY_EXTENSION)) return null;
  return { kind, id: name.slice(0, -ENTITY_EXTENSION.length) };
};

export const entityChanges = (index: ProjectIndex, changes: FileChange[], kinds: string[]): EntityChange[] => {
  const byFile = new Map(index.entities.filter((entity) => !entity.owner).map((entity) => [entity.file, entity]));
  const seen = new Set<string>();
  return changes.flatMap((change) => {
    const entity = byFile.get(change.file);
    const parsed = addressOfFile(change.file);
    const kind = entity?.kind ?? parsed?.kind;
    const address = entity?.address ?? (parsed ? `${parsed.kind}/${parsed.id}` : null);
    if (!kind || !address || seen.has(address)) return [];
    if (kinds.length && !kinds.some((wanted) => matchesKind(index.bundle, kind, wanted))) return [];
    seen.add(address);
    return [{ ...change, address, kind, summary: entity?.summary ?? '' }];
  });
};
