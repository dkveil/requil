import { childLinkOf, parentOfEntity, type ChildLink } from '@core/data';
import { parseAddress } from '@core/index';
import type { Bundle, CreateTreeStepInput, EntityData } from '@core/model';
import { loadProject, writeAgentDocs, writeTreeStep } from '@server/project-fs';

type NewStepParams = { dir: string; kind: string; id: string | undefined; data: EntityData; under: string | null; after: string | null };

type Address = { kind: string; id: string };

type Placement = { parent: Address; link: ChildLink } | { parent: null; link: null };

const failWith = (error: string) => {
  console.error(`ERROR ${error}`);
  return 1;
};

const addressOf = (text: string): Address | null => {
  const { kind, id } = parseAddress(text);
  return kind && id ? { kind, id } : null;
};

const exists = (bundle: Bundle, { kind, id }: Address) => (bundle.entities[kind] ?? []).some((entity) => entity.id === id);

const placementOf = (bundle: Bundle, kind: string, under: Address | null, after: Address | null): Placement | string => {
  if (under) {
    const link = childLinkOf(bundle, under.kind, kind);
    return link ? { parent: under, link } : `${under.kind} cannot hold a ${kind} as a child (no children field for it and no parent reference in ${kind}).`;
  }
  const found = after ? parentOfEntity(bundle, after.kind, after.id) : null;
  return found ? { parent: { kind: found.entity.kind, id: found.entity.id }, link: found.link } : { parent: null, link: null };
};

const inputOf = (params: NewStepParams, placement: Placement, after: Address | null): CreateTreeStepInput => {
  const { kind, id, data } = params;
  const sameKindAfter = after?.kind === kind ? after.id : undefined;
  if (!placement.parent) return { kind, id, data, orderAfter: sameKindAfter };
  if (placement.link.type === 'children') return { kind, id, data, parent: { ...placement.parent, field: placement.link.field, after: after?.id } };
  return { kind, id, data: { ...data, [placement.link.field]: placement.parent.id }, orderAfter: sameKindAfter };
};

export const runNewStep = (params: NewStepParams) => {
  const { dir, kind } = params;
  const under = params.under ? addressOf(params.under) : null;
  const after = params.after ? addressOf(params.after) : null;
  if (params.under && !under) return failWith(`--under expects kind/id, got “${params.under}”.`);
  if (params.after && !after) return failWith(`--after expects kind/id, got “${params.after}”.`);
  const bundle = loadProject(dir);
  const missing = [under, after].find((address) => address && !exists(bundle, address));
  if (missing) return failWith(`there is no entity ${missing.kind}/${missing.id}`);
  const placement = placementOf(bundle, kind, under, after);
  if (typeof placement === 'string') return failWith(placement);
  const result = writeTreeStep(dir, inputOf(params, placement, after));
  if (result.error != null) return failWith(result.error);
  writeAgentDocs(dir);
  const where = placement.parent ? ` under ${placement.parent.kind}/${placement.parent.id}` : '';
  console.log(`Created ${kind}/${result.id}${where}${after ? ` after ${after.kind}/${after.id}` : ''}: ${result.written.join(', ')}`);
  return 0;
};
