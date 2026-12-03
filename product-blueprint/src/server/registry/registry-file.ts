import fs from 'node:fs';
import path from 'node:path';
import { Document, parse, parseDocument } from 'yaml';
import { z } from '../../shared/lib/zod-setup';

const RegistryFileSchema = z.object({
  projects: z.array(z.object({ path: z.string().min(1) })).nullish(),
});

export type RegistryFileEntry = { path: string; dir: string };

const LOCAL_SUFFIX = '.local';

export const localRegistryPath = (registryPath: string) => {
  const extension = path.extname(registryPath);
  return `${registryPath.slice(0, registryPath.length - extension.length)}${LOCAL_SUFFIX}${extension}`;
};

const readEntries = (file: string): RegistryFileEntry[] => {
  if (!fs.existsSync(file)) return [];
  const parsed = RegistryFileSchema.safeParse(parse(fs.readFileSync(file, 'utf8')) ?? {});
  if (!parsed.success) throw new Error(`${file}: ${parsed.error.message}`);
  const base = path.dirname(file);
  return (parsed.data.projects ?? []).map((entry) => ({ path: entry.path, dir: path.resolve(base, entry.path) }));
};

export const readRegistryFile = (registryPath: string): RegistryFileEntry[] => {
  const seen = new Set<string>();
  return [...readEntries(registryPath), ...readEntries(localRegistryPath(registryPath))].filter((entry) => {
    if (seen.has(entry.dir)) return false;
    seen.add(entry.dir);
    return true;
  });
};

const openRegistryDocument = (file: string) => {
  if (!fs.existsSync(file)) return new Document({ projects: [] });
  const document = parseDocument(fs.readFileSync(file, 'utf8'));
  if (!document.get('projects')) document.set('projects', document.createNode([]));
  return document;
};

export const appendRegistryEntry = (registryPath: string, entryPath: string) => {
  const local = localRegistryPath(registryPath);
  const target = fs.existsSync(local) ? local : registryPath;
  const document = openRegistryDocument(target);
  document.addIn(['projects'], document.createNode({ path: entryPath }));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, document.toString());
};
