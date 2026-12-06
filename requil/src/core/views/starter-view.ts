import type { EntityAddress, FieldDef, KindDef, StarterViewType } from '@core/model';

export type StarterViewInput = {
  type: StarterViewType;
  id: string;
  name: string;
  kinds: KindDef[];
  source?: EntityAddress;
};

export type StarterView = { config: Record<string, unknown>; html?: string };

export type StarterViewResult = { view: StarterView; error: null } | { view: null; error: string };

const TITLE = ['{name}', '{title}', '{id}'];
const SUMMARY = '{summary}';
const ACCENTS = ['#3b82f6', '#0d9488', '#d97706', '#8b5cf6', '#e11d48', '#64748b'];
const DOC_LAYER = 'migration-layer';
const DOC_PAGE = 'mig';
const FALLBACK_LIST = 'notes';

const success = (config: Record<string, unknown>, html?: string): StarterViewResult => ({ view: html == null ? { config } : { config, html }, error: null });

const failure = (error: string): StarterViewResult => ({ view: null, error });

type ListField = { name: string; of: FieldDef };

const listFields = (kind: KindDef): ListField[] =>
  Object.entries(kind.fields).flatMap(([name, def]) => (def.type === 'list' ? [{ name, of: def.of }] : []));

const refTargets = (def: FieldDef) => (def.type === 'ref' ? [...(def.kind ? [def.kind] : []), ...(def.kinds ?? [])] : []);

const linkFieldOf = (list: ListField, kindIds: Set<string>) => {
  if (list.of.type !== 'object') return null;
  const match = Object.entries(list.of.fields).find(([, def]) => refTargets(def).some((target) => kindIds.has(target)));
  return match ? match[0] : null;
};

const cardList = (kind: KindDef, kindIds: Set<string>) => {
  const lists = listFields(kind);
  const linked = lists.find((list) => linkFieldOf(list, kindIds));
  if (linked) {
    const link = linkFieldOf(linked, kindIds);
    return { items: linked.name, itemText: [`{${link}.name}`, `{${link}}`] };
  }
  const plain = lists.find((list) => list.of.type === 'string') ?? lists[0];
  return { items: plain?.name ?? FALLBACK_LIST };
};

const graphView = (kinds: KindDef[]) => {
  const kindIds = new Set(kinds.map((kind) => kind.id));
  return {
    onCardClick: 'details',
    refEdges: true,
    home: { x: 20, y: 80, z: 1 },
    autoLayout: { mode: 'kinds' },
    nodes: kinds.map((kind, index) => ({
      kind: kind.id,
      accent: ACCENTS[index % ACCENTS.length],
      card: { type: 'list', title: TITLE, subtitle: SUMMARY, ...cardList(kind, kindIds) },
    })),
    edges: kinds.flatMap((kind) =>
      listFields(kind).flatMap((list) => {
        const target = linkFieldOf(list, kindIds);
        return target ? [{ kind: kind.id, list: list.name, target }] : [];
      }),
    ),
  };
};

export const parentFieldsOf = (kinds: KindDef[]) => [
  ...new Set(kinds.flatMap((kind) => Object.entries(kind.fields).flatMap(([name, def]) => (def.type === 'ref' && def.parent ? [name] : [])))),
];

const treeView = (kinds: KindDef[], parents: string[]) => ({
  kinds: kinds.map((kind) => kind.id),
  parent: parents.length === 1 ? parents[0] : parents,
  title: TITLE,
  text: SUMMARY,
  caption: '{$kindName}',
  heading: TITLE,
  anchors: { field: 'id' },
});

const listView = (kinds: KindDef[]) => ({
  kinds: kinds.map((kind) => kind.id),
  title: TITLE,
  subtitle: [SUMMARY],
  columns: [
    { label: 'Name', template: TITLE },
    ...(kinds.length > 1 ? [{ label: 'Kind', source: 'kind' }] : []),
    { label: 'State', field: 'state' },
    { label: 'Summary', template: [SUMMARY], wide: true },
  ],
});

const COMMON_STATE_FIELD = 'state';
const KANBAN_CARD_FIELDS = 3;

export const boardFieldOf = (kind: KindDef) => Object.entries(kind.fields).find(([, def]) => def.type === 'enum')?.[0] ?? null;

const isCardField = (def: FieldDef) => def.type === 'enum' || def.type === 'ref' || (def.type === 'list' && def.of.type === 'ref');

const kanbanView = (kind: KindDef) => {
  const field = boardFieldOf(kind) ?? COMMON_STATE_FIELD;
  const fields = Object.entries(kind.fields)
    .filter(([key, def]) => key !== field && key !== kind.idField && isCardField(def))
    .slice(0, KANBAN_CARD_FIELDS)
    .map(([key]) => key);
  return { kind: kind.id, field, card: { title: TITLE, fields } };
};

const docView = (kind: KindDef, source: EntityAddress) => {
  const headings = new Map((kind.sections ?? []).map((section) => [section.field, section.heading]));
  const sections = listFields(kind)
    .filter((list) => list.of.type === 'string')
    .map((list) => ({ type: 'section', title: headings.get(list.name) ?? list.name, when: list.name, blocks: [{ type: 'list', items: list.name }] }));
  return {
    layer: DOC_LAYER,
    page: DOC_PAGE,
    source,
    blocks: [{ type: 'heading', text: TITLE }, { type: 'paragraph', text: SUMMARY }, ...sections],
    empty: [{ type: 'paragraph', text: `The source entity ${source.kind}/${source.id} does not exist.` }],
  };
};

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const htmlPage = (id: string, name: string) => `<!--
  Custom page for the "${escapeHtml(name)}" view. Any HTML, CSS and scripts work here.
  The page runs in a sandboxed frame. Theme colors come as CSS variables:
  --bp-bg, --bp-surface, --bp-text, --bp-muted, --bp-line, --bp-accent.
  Link to an entity with <a data-entity="kind/id">text</a>.
-->
<main>
  <h1>${escapeHtml(name)}</h1>
  <p>This page is plain HTML stored in <code>views/${id}.html</code>. Ask your agent to fill it in, or edit the file yourself.</p>
</main>
`;

export const buildStarterView = ({ type, id, name, kinds, source }: StarterViewInput): StarterViewResult => {
  const base = { id, name, type };
  if (type === 'html') return success(base, htmlPage(id, name));
  if (type === 'links' || type === 'stages') return success(base);
  if (type === 'doc') {
    const kind = kinds.find((candidate) => candidate.id === source?.kind);
    if (!source || !kind) return failure('A document view needs a source entity.');
    return success({ ...base, ...docView(kind, source) });
  }
  if (!kinds.length) return failure('Choose at least one kind for this view.');
  if (type === 'graph') return success({ ...base, ...graphView(kinds) });
  if (type === 'list') return success({ ...base, ...listView(kinds) });
  const [boardKind] = kinds;
  if (type === 'kanban' && boardKind) return success({ ...base, ...kanbanView(boardKind) });
  const parents = parentFieldsOf(kinds);
  if (!parents.length) return failure('A tree view needs a kind with a parent reference (a ref field with parent: true).');
  return success({ ...base, ...treeView(kinds, parents) });
};
