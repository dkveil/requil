import { readPath, VIRTUAL_KIND_LABELS } from '@core/data';
import { formatAddress, type ProjectIndex } from '@core/index';
import type { Entity, EntityData, FieldDef, KindDef } from '@core/model';
import { addressTitle } from '@features/details';

import { pageValue, type PageValue } from './page-values';

export type PageProperty = { key: string; label: string; description?: string; value: PageValue };

export type PageText = { key: string; heading: string | null } & ({ type: 'markdown'; text: string } | { type: 'list'; items: string[] });

export type PageModel = {
  kind: string;
  id: string;
  kindName: string;
  kindPlural: string;
  title: string;
  properties: PageProperty[];
  texts: PageText[];
  entity: Entity | null;
  kindDef: KindDef | null;
};

export type PageModelInput = { index: ProjectIndex; kind: string; id: string; stateKey: string; evidenceKey: string };

const TITLE_FIELDS = ['name', 'title'];
const NOTES_KEY = '(notes)';
const WORD_BOUNDARY_PATTERN = /([a-z])([A-Z])|[-_]+/g;

export const fieldLabel = (key: string) => {
  const spaced = key.replace(WORD_BOUNDARY_PATTERN, (_match, lower: string | undefined, upper: string | undefined) => (lower && upper ? `${lower} ${upper.toLowerCase()}` : ' ')).trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

const titleField = (data: EntityData) => TITLE_FIELDS.find((key) => typeof data[key] === 'string' && data[key]);

const proseKeys = (kind: KindDef | null) =>
  new Set([...(kind?.sections ?? []).map((section) => section.field.split('.')[0] ?? section.field), ...(kind?.body ? [kind.body] : [])]);

const isTextDef = (def: FieldDef | undefined) => def?.type === 'text';

const buildProperties = (input: PageModelInput, kind: KindDef | null, data: EntityData): PageProperty[] => {
  const skipped = new Set([...proseKeys(kind), ...(kind?.idField ? [kind.idField] : []), titleField(data) ?? '', input.evidenceKey]);
  return Object.entries(data).flatMap(([key, value]): PageProperty[] => {
    const def = kind?.fields[key];
    if (skipped.has(key) || isTextDef(def) || def?.type === 'url') return [];
    if (key === input.stateKey && typeof value === 'string' && value) return [{ key, label: fieldLabel(key), value: { type: 'tag', text: value, state: value } }];
    const shown = pageValue(input.index, def, value);
    return shown ? [{ key, label: fieldLabel(key), description: def?.description, value: shown }] : [];
  });
};

const stringList = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && !!item) : []);

const buildTexts = (kind: KindDef | null, data: EntityData, notes: string | undefined): PageText[] => {
  const notesText: PageText[] = notes?.trim() ? [{ key: NOTES_KEY, heading: null, type: 'markdown', text: notes }] : [];
  const sections = (kind?.sections ?? []).flatMap((section): PageText[] => {
    const value = readPath(data, section.field);
    if (section.type === 'list') {
      const items = stringList(value);
      return items.length ? [{ key: section.field, heading: section.heading, type: 'list', items }] : [];
    }
    return typeof value === 'string' && value.trim() ? [{ key: section.field, heading: section.heading, type: 'markdown', text: value }] : [];
  });
  const body = kind?.body && typeof data[kind.body] === 'string' && String(data[kind.body]).trim() ? [{ key: kind.body, heading: null, type: 'markdown' as const, text: String(data[kind.body]) }] : [];
  const covered = proseKeys(kind);
  const textFields = Object.entries(kind?.fields ?? {}).flatMap(([key, def]): PageText[] => {
    const value = data[key];
    return isTextDef(def) && !covered.has(key) && typeof value === 'string' && value.trim() ? [{ key, heading: fieldLabel(key), type: 'markdown', text: value }] : [];
  });
  return [...notesText, ...body, ...sections, ...textFields];
};

export const buildPageModel = (input: PageModelInput): PageModel | null => {
  const { index, kind, id } = input;
  const address = formatAddress(kind, id);
  const node = index.nodes.find((item) => item.address === address && !item.owner) ?? index.nodes.find((item) => item.address === address);
  if (!node) return null;
  const kindDef = index.bundle.kinds[kind] ?? null;
  const entity = (index.bundle.entities[kind] ?? []).find((item) => item.id === id) ?? null;
  const label = VIRTUAL_KIND_LABELS[kind];
  return {
    kind,
    id,
    kindName: kindDef?.name ?? label?.name ?? kind,
    kindPlural: kindDef?.plural ?? kindDef?.name ?? label?.plural ?? kind,
    title: addressTitle(index.bundle, index, address),
    properties: buildProperties(input, kindDef, node.data),
    texts: buildTexts(kindDef, node.data, node.notes),
    entity,
    kindDef,
  };
};
