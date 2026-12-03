import fs from 'node:fs';
import path from 'node:path';
import { Document, parse, parseDocument } from 'yaml';
import { z } from '../../shared/lib/zod-setup';

const RegistryFileSchema = z.object({
  projects: z.array(z.object({ path: z.string().min(1) })).nullish(),
});

export type RegistryFileEntry = { path: string; dir: string };

export const readRegistryFile = (registryPath: string): RegistryFileEntry[] => {
  if (!fs.existsSync(registryPath)) return [];
  const parsed = RegistryFileSchema.safeParse(parse(fs.readFileSync(registryPath, 'utf8')) ?? {});
  if (!parsed.success) throw new Error(`${registryPath}: ${parsed.error.message}`);
  const base = path.dirname(registryPath);
  return (parsed.data.projects ?? []).map((entry) => ({ path: entry.path, dir: path.resolve(base, entry.path) }));
};

const openRegistryDocument = (registryPath: string) => {
  if (!fs.existsSync(registryPath)) return new Document({ projects: [] });
  const document = parseDocument(fs.readFileSync(registryPath, 'utf8'));
  if (!document.get('projects')) document.set('projects', document.createNode([]));
  return document;
};

export const appendRegistryEntry = (registryPath: string, entryPath: string) => {
  const document = openRegistryDocument(registryPath);
  document.addIn(['projects'], document.createNode({ path: entryPath }));
  fs.mkdirSync(path.dirname(registryPath), { recursive: true });
  fs.writeFileSync(registryPath, document.toString());
};
