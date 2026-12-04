import { isMap, isScalar, parseDocument, stringify, type Document, type Pair } from 'yaml';

type ScalarValue = string | null;

const NEWLINE = '\n';

const pairOf = (document: Document, key: string) => {
  const map = document.contents;
  if (!isMap(map) || map.flow) return null;
  return (map.items as Pair[]).find((pair) => isScalar(pair.key) && pair.key.value === key) ?? null;
};

const scalarText = (value: string) => stringify(value).replace(/\n$/, '');

const lineStartOf = (text: string, index: number) => text.lastIndexOf(NEWLINE, index - 1) + 1;

const lineEndOf = (text: string, index: number) => {
  const end = text.indexOf(NEWLINE, index);
  return end < 0 ? text.length : end + 1;
};

const keyStartOf = (pair: Pair) => (isScalar(pair.key) ? (pair.key.range?.[0] ?? null) : null);

const valueRangeOf = (pair: Pair) => (isScalar(pair.value) && pair.value.range ? pair.value.range : null);

const replaceValue = (text: string, pair: Pair, value: string) => {
  const range = valueRangeOf(pair);
  if (!range) return null;
  const [start, end] = range;
  if (text.slice(start, end).includes(NEWLINE)) return null;
  return `${text.slice(0, start)}${scalarText(value)}${text.slice(end)}`;
};

const removePair = (text: string, pair: Pair) => {
  const keyStart = keyStartOf(pair);
  const range = valueRangeOf(pair);
  if (keyStart == null || !range || lineStartOf(text, keyStart) !== keyStart) return null;
  return `${text.slice(0, keyStart)}${text.slice(lineEndOf(text, range[1]))}`;
};

const insertPair = (text: string, anchor: Pair, key: string, value: string) => {
  const range = valueRangeOf(anchor);
  if (!range) return null;
  const end = lineEndOf(text, range[1]);
  const before = text.slice(0, end);
  const line = `${key}: ${scalarText(value)}${NEWLINE}`;
  return `${before}${before.endsWith(NEWLINE) ? '' : NEWLINE}${line}${text.slice(end)}`;
};

const editInPlace = (text: string, key: string, value: ScalarValue, after: string[]) => {
  const document = parseDocument(text);
  const pair = pairOf(document, key);
  if (pair) return value == null ? removePair(text, pair) : replaceValue(text, pair, value);
  if (value == null) return text;
  const anchor = after.map((name) => pairOf(document, name)).find((candidate) => candidate != null);
  return anchor ? insertPair(text, anchor, key, value) : null;
};

const editThroughDocument = (text: string, key: string, value: ScalarValue) => {
  const document = parseDocument(text);
  if (value == null) document.delete(key);
  else document.set(key, value);
  return document.toString();
};

const entriesOf = (text: string) => {
  const data: unknown = parseDocument(text).toJS();
  return data && typeof data === 'object' ? new Map(Object.entries(data)) : null;
};

const othersOf = (entries: Map<string, unknown>, key: string) => JSON.stringify([...entries].filter(([name]) => name !== key));

const isFaithful = (original: string, edited: string, key: string, value: ScalarValue) => {
  const before = entriesOf(original);
  const after = entriesOf(edited);
  if (!before || !after) return false;
  const current = after.get(key);
  const isSet = value == null ? current == null : current === value;
  return isSet && othersOf(before, key) === othersOf(after, key);
};

export const setTopLevelScalar = (text: string, key: string, value: ScalarValue, after: string[]): string => {
  const edited = editInPlace(text, key, value, after);
  return edited != null && isFaithful(text, edited, key, value) ? edited : editThroughDocument(text, key, value);
};
