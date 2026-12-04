import { baseAddress, findEntities, parseAddress, type ProjectIndex } from '@core/index';
import { VIRTUAL_KIND_LABELS } from '@core/data';
import type { Bundle } from '@core/model';
import type { PaletteGroup, PaletteItem } from './palette-item.types';

const ENTITY_LIMIT = 40;
const MATCHED_ON_ID = 'id';

type EntityTarget = { kind: string; id: string };

type BuildEntityGroupsParams = {
  index: ProjectIndex;
  bundle: Bundle;
  query: string;
  onOpen: (target: EntityTarget) => void;
  onOpenPage: (target: EntityTarget) => void;
};

const kindTitle = (bundle: Bundle, kind: string) => bundle.kinds[kind]?.plural ?? bundle.kinds[kind]?.name ?? VIRTUAL_KIND_LABELS[kind]?.plural ?? kind;

const matchedOn = (where: string) => (where === MATCHED_ON_ID ? '' : `dopasowano: ${where}`);

export const buildEntityGroups = ({ index, bundle, query, onOpen, onOpenPage }: BuildEntityGroupsParams): PaletteGroup[] => {
  const groups = new Map<string, PaletteItem[]>();
  for (const hit of findEntities(index, query).slice(0, ENTITY_LIMIT)) {
    const entity = index.byAddress.get(hit.address);
    const parsed = parseAddress(baseAddress(hit.address));
    const kind = entity?.kind ?? parsed.kind;
    const id = entity?.id ?? parsed.id;
    if (!kind) continue;
    const items = groups.get(kind) ?? [];
    items.push({
      id: `entity:${hit.address}`,
      title: id,
      detail: hit.summary,
      meta: [bundle.kinds[kind]?.name ?? VIRTUAL_KIND_LABELS[kind]?.name ?? kind, matchedOn(hit.where)].filter(Boolean).join(' · '),
      run: () => onOpen({ kind, id }),
      ...(bundle.kinds[kind] ? { runAlt: () => onOpenPage({ kind, id }) } : {}),
    });
    groups.set(kind, items);
  }
  return [...groups].map(([kind, items]) => ({ id: `kind:${kind}`, title: kindTitle(bundle, kind), items }));
};
