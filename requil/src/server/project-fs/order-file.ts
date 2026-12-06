import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isScalar, isSeq, parseDocument, type Document } from 'yaml';
import { orderFilePath } from '@core/bundle';
import { stringifyYaml, YAML_WRITE_OPTIONS } from '@core/format';

const EMPTY_ORDER_TEXT = '[]\n';

export const orderText = (ids: string[]) => (ids.length ? stringifyYaml(ids) : EMPTY_ORDER_TEXT);

export const writeOrder = (dir: string, kind: string, ids: string[]) => {
  writeFileSync(join(dir, orderFilePath(kind)), orderText(ids), 'utf8');
};

export const appendedOrderText = (text: string, id: string) => {
  const document: Document = parseDocument(text);
  const list = document.contents;
  if (!isSeq(list)) return orderText([id]);
  list.add(document.createNode(id));
  return document.toString(YAML_WRITE_OPTIONS);
};

export const insertedOrderText = (text: string, id: string, after: string) => {
  const document: Document = parseDocument(text);
  const list = document.contents;
  if (!isSeq(list)) return orderText([id]);
  const index = list.items.findIndex((item) => isScalar(item) && String(item.value) === after);
  if (index < 0) list.add(document.createNode(id));
  else list.items.splice(index + 1, 0, document.createNode(id));
  return document.toString(YAML_WRITE_OPTIONS);
};

export const appendToOrder = (dir: string, kind: string, id: string) => {
  const path = join(dir, orderFilePath(kind));
  writeFileSync(path, existsSync(path) ? appendedOrderText(readFileSync(path, 'utf8'), id) : orderText([id]), 'utf8');
};

export const removeFromOrder = (dir: string, kind: string, id: string) => {
  const path = join(dir, orderFilePath(kind));
  if (!existsSync(path)) return;
  const document = parseDocument(readFileSync(path, 'utf8'));
  const list = document.contents;
  if (!isSeq(list)) return;
  const index = list.items.findIndex((item) => isScalar(item) && String(item.value) === id);
  if (index < 0) return;
  list.items.splice(index, 1);
  writeFileSync(path, document.toString(YAML_WRITE_OPTIONS), 'utf8');
};
