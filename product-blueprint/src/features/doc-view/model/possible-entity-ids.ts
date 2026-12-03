import { embeddedId, isRecord, readPath } from '@core/data';
import type { Bundle } from '@core/model';
import type { Overlay, SwitchesConfig } from '@core/switches';

const embeddedIds = (bundle: Bundle, kind: string, list: unknown): string[] =>
  Array.isArray(list) ? list.map((item) => embeddedId(bundle, kind, item)).filter(Boolean) : [];

const overlayIds = (bundle: Bundle, overlay: Overlay, data: unknown): string[] => {
  const source = readPath(data, overlay.source);
  if (overlay.op === 'add' || overlay.op === 'merge') return embeddedIds(bundle, overlay.kind, source);
  if (overlay.op === 'extend') return isRecord(source) ? Object.keys(source) : [];
  return [];
};

export const possibleEntityIds = (bundle: Bundle, config: SwitchesConfig | null, kind: string): Set<string> => {
  const ids = new Set((bundle.entities[kind] ?? []).map((entity) => entity.id));
  if (!config) return ids;
  const switches = bundle.entities[config.kind] ?? [];
  for (const overlay of config.overlays.filter((item) => item.kind === kind)) {
    for (const entity of switches) for (const id of overlayIds(bundle, overlay, entity.data)) ids.add(id);
  }
  return ids;
};
