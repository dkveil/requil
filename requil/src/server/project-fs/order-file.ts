import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isScalar, isSeq, parseDocument, type Document } from 'yaml';
import { orderFilePath } from '@core/bundle';
import { stringifyYaml, YAML_WRITE_OPTIONS } from '@core/format';

export const writeOrder = (dir: string, kind: string, ids: string[]) => {
  writeFileSync(join(dir, orderFilePath(kind)), ids.length ? stringifyYaml(ids) : '[]\n', 'utf8');
};

export const appendToOrder = (dir: string, kind: string, id: string) => {
  const path = join(dir, orderFilePath(kind));
  if (!existsSync(path)) {
    writeOrder(dir, kind, [id]);
    return;
  }
  const document: Document = parseDocument(readFileSync(path, 'utf8'));
  const list = document.contents;
  if (!isSeq(list)) {
    writeOrder(dir, kind, [id]);
    return;
  }
  list.add(document.createNode(id));
  writeFileSync(path, document.toString(YAML_WRITE_OPTIONS), 'utf8');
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
