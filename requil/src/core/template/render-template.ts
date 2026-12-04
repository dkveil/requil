import { readPath } from '@core/data';
import type { Bundle, FieldDef } from '@core/model';

import { applyLabel, referencedOrNull, type RefLabeler } from './label-filter';
import { resolveValue, type ResolvedValue } from './resolve-path';
import { entityScope, type TemplateScope } from './template-scope';

export type TemplateSource = string | string[];

export type TemplateContext = { bundle: Bundle; scope: TemplateScope };

type PathReader = (path: string) => ResolvedValue;

type Reader = { read: PathReader; bundle: Bundle | null; labelRef: RefLabeler };

const PLACEHOLDER = /\{([^{}]+)\}/g;
const FILTER_SEPARATOR = '|';
const JOIN_SEPARATOR = ', ';
const LABEL_FILTER = 'label';
const ARGUMENT_SEPARATOR = ':';
const CUT_FILTER = 'cut';
const CUT_ELLIPSIS = '...';
const CUT_TRAILING_PATTERN = /[\s,.;:-]+$/u;
const WHITESPACE_PATTERN = /\s+/g;
const WIKILINK_PATTERN = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
const MARKDOWN_LINK_PATTERN = /\[([^\]]+)\]\([^)]*\)/g;
const MARKDOWN_HEADING_PATTERN = /(^|\s)#{1,6}\s+/g;
const MARKDOWN_MARK_PATTERN = /\*\*|`/g;

const plainText = (value: unknown) =>
  formatValue(value)
    .replace(WIKILINK_PATTERN, (_match, target: string, text?: string) => (text ?? target).trim())
    .replace(MARKDOWN_LINK_PATTERN, '$1')
    .replace(MARKDOWN_HEADING_PATTERN, '$1')
    .replace(MARKDOWN_MARK_PATTERN, '')
    .replace(WHITESPACE_PATTERN, ' ')
    .trim();

const FILTERS: Record<string, (value: unknown) => unknown> = {
  join: (value) => (Array.isArray(value) ? value.map(formatValue).join(JOIN_SEPARATOR) : value),
  count: (value) => (Array.isArray(value) ? value.length : 0),
  plain: plainText,
};

const formatValue = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map(formatValue).join(JOIN_SEPARATOR);
  return '';
};

const cutText = (value: unknown, argument: string): string => {
  const text = formatValue(value);
  const limit = Number(argument);
  if (!Number.isInteger(limit) || limit <= 0 || text.length <= limit) return text;
  const slice = text.slice(0, limit);
  const space = slice.lastIndexOf(' ');
  return `${(space > 0 ? slice.slice(0, space) : slice).replace(CUT_TRAILING_PATTERN, '')}${CUT_ELLIPSIS}`;
};

const applyFilter = (reader: Reader, current: ResolvedValue, filter: string): ResolvedValue => {
  const [name = '', argument = ''] = filter.split(ARGUMENT_SEPARATOR, 2).map((part) => part.trim());
  if (name === CUT_FILTER) return { value: cutText(current.value, argument) };
  if (name === LABEL_FILTER) return { value: applyLabel(reader.bundle, current, reader.labelRef) };
  return { value: FILTERS[name]?.(current.value) ?? current.value };
};

const evaluateWith = (reader: Reader, expression: string): unknown => {
  const [path = '', ...filters] = expression.split(FILTER_SEPARATOR).map((part) => part.trim());
  return filters.reduce((current, name) => applyFilter(reader, current, name), reader.read(path)).value;
};

const placeholders = (template: string): string[] => [...template.matchAll(PLACEHOLDER)].map((match) => match[1] ?? '');

const isFilled = (value: unknown): boolean => {
  if (value == null || value === '') return false;
  return !Array.isArray(value) || value.length > 0;
};

const fillWith = (reader: Reader, template: string): string =>
  template.replace(PLACEHOLDER, (_match, expression: string) => formatValue(evaluateWith(reader, expression)));

const chooseVariant = (source: TemplateSource, reader: Reader): string => {
  const variants = Array.isArray(source) ? source : [source];
  const chosen = variants.find((variant) => placeholders(variant).every((expression) => isFilled(evaluateWith(reader, expression))));
  return chosen ?? variants[variants.length - 1] ?? '';
};

const plainRefLabel: RefLabeler = (bundle, def, id) => referencedOrNull(bundle, def, id)?.id ?? id;

const summaryRefLabel: RefLabeler = (bundle, def: FieldDef, id) => {
  const target = referencedOrNull(bundle, def, id);
  if (!target) return id;
  const template = bundle.kinds[target.kind]?.summary;
  if (!template || (Array.isArray(template) && !template.length)) return target.id;
  const reader = scopeReader({ bundle, scope: entityScope(bundle, target) }, plainRefLabel);
  const text = fillWith(reader, chooseVariant(template, reader)).replace(WHITESPACE_PATTERN, ' ').trim();
  return text || target.id;
};

const scopeReader = (context: TemplateContext, labelRef: RefLabeler = summaryRefLabel): Reader => ({
  read: (path) => resolveValue(context.bundle, context.scope, path),
  bundle: context.bundle,
  labelRef,
});

export const templatePaths = (source: TemplateSource): string[] =>
  (Array.isArray(source) ? source : [source]).flatMap(placeholders);

export const pickVariant = (source: TemplateSource, context: TemplateContext): string => chooseVariant(source, scopeReader(context));

export const render = (source: TemplateSource, context: TemplateContext): string => {
  const reader = scopeReader(context);
  return fillWith(reader, chooseVariant(source, reader));
};

export const fillTemplate = (template: string, data: unknown): string =>
  fillWith({ read: (path) => ({ value: readPath(data, path) }), bundle: null, labelRef: plainRefLabel }, template);
