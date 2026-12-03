import type { Bundle, Entity, FieldDef, KindDef } from '@core/model';

type Json = Record<string, unknown>;

const ref = (kind: string): FieldDef => ({ type: 'ref', kind });

const objectList = (fields: Record<string, FieldDef>): FieldDef => ({ type: 'list', of: { type: 'object', fields, open: true } });

const sourceList = objectList({ sys: ref('system'), table: ref('table') });

const stepFields: Record<string, FieldDef> = {
  lane: ref('lane'),
  reads: sourceList,
  writes: sourceList,
  sends: objectList({ to: ref('lane') }),
};

const kind = (id: string, fields: Record<string, FieldDef>, idField: string | false = 'id'): KindDef => ({
  id,
  name: id,
  idField,
  fields,
  open: true,
});

const KINDS: Record<string, KindDef> = {
  feature: kind('feature', {
    tables: { type: 'list', of: { type: 'embed', kind: 'table' } },
    externals: { type: 'list', of: { type: 'embed', kind: 'external' } },
    requires: { type: 'list', of: ref('feature') },
    choice: ref('choice'),
  }),
  choice: kind('choice', {}, false),
  table: kind('table', { fields: objectList({ fk: ref('table') }) }),
  external: kind('external', {}),
  step: kind('step', { ...stepFields, kids: { type: 'children', kind: 'step' }, effects: objectList(stepFields) }),
  lane: kind('lane', { sys: ref('system') }),
  system: kind('system', {}, false),
  decision: kind('decision', { related: { type: 'list', of: ref('feature') }, tables: { type: 'list', of: ref('table') } }),
  'default-change': kind('default-change', {}, false),
};

const asList = (value: unknown): Json[] => (Array.isArray(value) ? (value as Json[]) : []);

const entity = (kindId: string, id: string, data: Json): Entity => ({ id, kind: kindId, data, file: `entities/${kindId}/${id}.md` });

const splitTree = (roots: Json[]): Entity[] => {
  const steps: Entity[] = [];
  const visit = (node: Json) => {
    const kids = asList(node.kids);
    const data = Object.fromEntries(
      Object.entries(node).map(([key, value]) => [key, key === 'kids' ? kids.map((kid) => kid.id) : value]),
    );
    steps.push(entity('step', String(node.id), data));
    kids.forEach(visit);
  };
  roots.forEach(visit);
  return steps;
};

export const buildPatternBundle = (schema: Json, systems: Record<string, Json>, switchesConfig: unknown): Bundle => {
  const choices = (schema.choices ?? {}) as Record<string, Json>;
  return {
    root: 'pattern',
    project: { id: 'pattern', name: 'pattern' },
    conditions: { when: 'feature', unless: 'hiddenBy' },
    kinds: KINDS,
    entities: {
      feature: asList(schema.features).map((item) => entity('feature', String(item.id), item)),
      choice: Object.entries(choices).map(([id, data]) => entity('choice', id, data)),
      table: asList(schema.tables).map((item) => entity('table', String(item.id), item)),
      external: asList(schema.externals).map((item) => entity('external', String(item.id), item)),
      step: splitTree(asList(schema.tree)),
      lane: asList(schema.lanes).map((item) => entity('lane', String(item.id), item)),
      system: Object.entries(systems).map(([id, data]) => entity('system', id, data)),
      decision: asList(schema.decisions).map((item) => entity('decision', String(item.id), item)),
      'default-change': asList(schema.defaultChanges).map((item) => entity('default-change', `rev-${String(item.rev)}`, item)),
    },
    views: [],
    switchesConfig,
    detailsConfig: null,
    exports: {},
    concepts: [],
    linked: {},
    findings: [],
  };
};
