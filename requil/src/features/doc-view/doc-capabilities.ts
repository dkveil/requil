import { defAtPath, isRecord, itemDef, kindObjectDef, refKinds } from '@core/data';
import type { Bundle, FieldDef } from '@core/model';
import { DocViewConfigSchema } from '@core/views';
import type { ViewCapabilities, ViewCapabilityContext } from '@features/views/view-capabilities';

export const DOC_VIEW_TYPE = 'doc';

const ITEMS_KEY = 'items';

const collectItemPaths = (value: unknown, found: Set<string>): Set<string> => {
  if (Array.isArray(value)) value.forEach((item) => collectItemPaths(item, found));
  if (!isRecord(value)) return found;
  for (const [key, item] of Object.entries(value)) {
    if (key === ITEMS_KEY && typeof item === 'string') found.add(item);
    else collectItemPaths(item, found);
  }
  return found;
};

const kindsOfDef = (def: FieldDef | undefined): string[] => {
  if (!def) return [];
  if (def.type === 'children' || def.type === 'embed') return [def.kind];
  if (def.type === 'ref') return refKinds(def);
  return def.type === 'list' ? kindsOfDef(itemDef(def)) : [];
};

const shownKinds = (bundle: Bundle, view: ViewCapabilityContext['view']): Set<string> => {
  const parsed = DocViewConfigSchema.safeParse(view);
  if (!parsed.success) return new Set();
  const { source, blocks } = parsed.data;
  const root = kindObjectDef(bundle, source.kind);
  const nested = [...collectItemPaths(blocks, new Set())].flatMap((path) => kindsOfDef(defAtPath(root, path)));
  return new Set([source.kind, ...nested]);
};

export const DOC_VIEW_CAPABILITIES: ViewCapabilities = {
  isEntityShown: ({ bundle, engine, switchState, view }, kind, id) => {
    if (!shownKinds(bundle, view).has(kind)) return false;
    const found = engine.effective(switchState, kind).find((item) => item.id === id);
    return !!found && engine.isOn(switchState, found.data);
  },
  domId: (_context, _kind, id) => id,
  showsKind: ({ bundle, view }, kind) => shownKinds(bundle, view).has(kind),
};
