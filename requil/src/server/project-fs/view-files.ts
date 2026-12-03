import fs from 'node:fs';
import path from 'node:path';
import { isSeq, parseDocument, stringify } from 'yaml';
import { isEntityId, PROJECT_FILE, viewHtmlPath, VIEWS_DIR } from '@core/bundle';
import type { Bundle, CreateViewInput } from '@core/model';
import { buildStarterView } from '@core/views';
import { uniqueSlug } from '@shared/lib/slugify';
import { readLayout, writeUiFile } from '@server/ui-state';

export type ViewWriteResult = { id: string; error: null } | { id: null; error: string; status: number };

const VIEW_FILE_PATTERN = /\.ya?ml$/;
const VIEW_FILE_EXTENSION = '.yaml';
const YAML_LINE_WIDTH = 120;
const COPY_ID_SUFFIX = '-copy';
const COPY_NAME_SUFFIX = ' copy';

const success = (id: string): ViewWriteResult => ({ id, error: null });

const failure = (status: number, error: string): ViewWriteResult => ({ id: null, error, status });

const viewsDirOf = (dir: string) => path.join(dir, VIEWS_DIR);

const viewFileNames = (dir: string) => (fs.existsSync(viewsDirOf(dir)) ? fs.readdirSync(viewsDirOf(dir)).filter((name) => VIEW_FILE_PATTERN.test(name)) : []);

const idOfFile = (name: string) => name.replace(VIEW_FILE_PATTERN, '');

const listViewIds = (dir: string) => viewFileNames(dir).map(idOfFile).sort();

const findViewFile = (dir: string, id: string) => {
  const name = viewFileNames(dir).find((candidate) => idOfFile(candidate) === id);
  return name ? path.join(viewsDirOf(dir), name) : null;
};

const htmlFileOf = (dir: string, id: string) => path.join(dir, viewHtmlPath(id));

const readProjectDocument = (dir: string) => parseDocument(fs.readFileSync(path.join(dir, PROJECT_FILE), 'utf8'));

const listedOrder = (dir: string): string[] => {
  const views = readProjectDocument(dir).toJS()?.views;
  return Array.isArray(views) ? views.map(String) : [];
};

const effectiveOrder = (dir: string) => {
  const existing = listViewIds(dir);
  const listed = listedOrder(dir).filter((id) => existing.includes(id));
  return [...listed, ...existing.filter((id) => !listed.includes(id))];
};

const writeOrder = (dir: string, order: string[]) => {
  const document = readProjectDocument(dir);
  const node = document.createNode(order);
  if (isSeq(node)) node.flow = true;
  document.set('views', node);
  fs.writeFileSync(path.join(dir, PROJECT_FILE), document.toString({ flowCollectionPadding: false }));
};

const starterKinds = (bundle: Bundle, input: CreateViewInput) => {
  const ids = input.type === 'doc' && input.source ? [input.source.kind] : (input.kinds ?? []);
  return ids.flatMap((id) => {
    const kind = bundle.kinds[id];
    return kind ? [kind] : [];
  });
};

export const createView = (dir: string, bundle: Bundle, input: CreateViewInput): ViewWriteResult => {
  const name = input.name.trim();
  if (!name) return failure(400, 'The view needs a name.');
  const id = uniqueSlug(name, new Set(listViewIds(dir)));
  const built = buildStarterView({ type: input.type, id, name, kinds: starterKinds(bundle, input), source: input.source });
  if (built.error != null) return failure(400, built.error);
  const order = effectiveOrder(dir);
  fs.mkdirSync(viewsDirOf(dir), { recursive: true });
  fs.writeFileSync(path.join(viewsDirOf(dir), `${id}${VIEW_FILE_EXTENSION}`), stringify(built.view.config, { lineWidth: YAML_LINE_WIDTH }));
  if (built.view.html != null) fs.writeFileSync(htmlFileOf(dir, id), built.view.html);
  writeOrder(dir, [...order, id]);
  return success(id);
};

const requireViewFile = (dir: string, id: string) => (isEntityId(id) ? findViewFile(dir, id) : null);

const missingView = (id: string) => failure(404, `There is no view "${id}".`);

export const renameView = (dir: string, id: string, name: string): ViewWriteResult => {
  const file = requireViewFile(dir, id);
  if (!file) return missingView(id);
  if (!name.trim()) return failure(400, 'The view needs a name.');
  const document = parseDocument(fs.readFileSync(file, 'utf8'));
  document.set('name', name.trim());
  fs.writeFileSync(file, document.toString());
  return success(id);
};

export const deleteView = (dir: string, id: string): ViewWriteResult => {
  const file = requireViewFile(dir, id);
  if (!file) return missingView(id);
  const order = effectiveOrder(dir).filter((entry) => entry !== id);
  fs.rmSync(file);
  fs.rmSync(htmlFileOf(dir, id), { force: true });
  writeOrder(dir, order);
  return success(id);
};

const copyLayout = (dir: string, from: string, to: string) => {
  const layout = readLayout(dir);
  const source = layout[from];
  if (source) writeUiFile(dir, 'layout', { ...layout, [to]: source });
};

export const duplicateView = (dir: string, id: string): ViewWriteResult => {
  const file = requireViewFile(dir, id);
  if (!file) return missingView(id);
  const copyId = uniqueSlug(`${id}${COPY_ID_SUFFIX}`, new Set(listViewIds(dir)));
  const document = parseDocument(fs.readFileSync(file, 'utf8'));
  document.set('id', copyId);
  document.set('name', `${String(document.get('name') ?? id)}${COPY_NAME_SUFFIX}`);
  const order = effectiveOrder(dir);
  fs.writeFileSync(path.join(viewsDirOf(dir), `${copyId}${VIEW_FILE_EXTENSION}`), document.toString());
  if (fs.existsSync(htmlFileOf(dir, id))) fs.copyFileSync(htmlFileOf(dir, id), htmlFileOf(dir, copyId));
  copyLayout(dir, id, copyId);
  writeOrder(dir, order.flatMap((entry) => (entry === id ? [entry, copyId] : [entry])));
  return success(copyId);
};

export const setViewOrder = (dir: string, order: string[]): ViewWriteResult => {
  const existing = effectiveOrder(dir);
  const isSameSet = order.length === existing.length && existing.every((id) => order.includes(id));
  if (!isSameSet) return failure(400, 'The order must list every view of the project exactly once.');
  writeOrder(dir, order);
  return success(order[0] ?? '');
};
