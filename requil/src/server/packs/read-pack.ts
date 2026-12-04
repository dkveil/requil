import fs from 'node:fs';
import path from 'node:path';
import type { PackEntry } from '@core/model';
import { isPackId, type PackFiles, type PackSource } from '@core/packs';
import { readPackManifest, TEMPLATE_MANIFEST_FILE, type PackManifest } from '@server/registry';

export const PACK_README_FILE = 'README.md';

const PACK_ONLY_FILES = new Set([TEMPLATE_MANIFEST_FILE, PACK_README_FILE]);

const listFiles = (root: string, relative = ''): string[] =>
  fs.readdirSync(path.join(root, relative), { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.')) return [];
    const child = relative ? `${relative}/${entry.name}` : entry.name;
    return entry.isDirectory() ? listFiles(root, child) : [child];
  });

export const readPackFiles = (dir: string): PackFiles =>
  Object.fromEntries(
    listFiles(dir)
      .filter((file) => !PACK_ONLY_FILES.has(file))
      .sort()
      .map((file) => [file, fs.readFileSync(path.join(dir, file), 'utf8')]),
  );

export const toPackEntry = ({ id, name, description, version, tags, contents, requires, includes }: PackManifest): PackEntry => ({
  id,
  name,
  description,
  version,
  tags,
  contents,
  requires,
  includes,
});

export const resolvePackDir = (packsRoot: string, packId: string) => (isPackId(packId) ? path.join(packsRoot, packId) : null);

export type LoadedPack = { dir: string; manifest: PackManifest; source: PackSource };

const loadIncludes = (packsRoot: string, manifest: PackManifest, seen: string[]): PackSource[] | null => {
  const includes: PackSource[] = [];
  for (const includeId of manifest.includes) {
    if (seen.includes(includeId)) return null;
    const included = loadPackChain(packsRoot, includeId, [...seen, includeId]);
    if (!included) return null;
    includes.push(...(included.source.includes ?? []), { ...included.source, includes: [] });
  }
  return includes;
};

const loadPackChain = (packsRoot: string, packId: string, seen: string[]): LoadedPack | null => {
  const dir = resolvePackDir(packsRoot, packId);
  const manifest = dir ? readPackManifest(dir) : null;
  if (!dir || !manifest || manifest.id !== packId) return null;
  const includes = loadIncludes(packsRoot, manifest, seen);
  if (!includes) return null;
  const source = { id: manifest.id, version: manifest.version, requires: manifest.requires, files: readPackFiles(dir), viewOrder: manifest.contents.views, includes };
  return { dir, manifest, source };
};

export const loadPack = (packsRoot: string, packId: string): LoadedPack | null => loadPackChain(packsRoot, packId, [packId]);

export const listPacks = (packsRoot: string): PackEntry[] => {
  if (!fs.existsSync(packsRoot)) return [];
  return fs
    .readdirSync(packsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .flatMap((id) => {
      const manifest = readPackManifest(path.join(packsRoot, id));
      return manifest && manifest.id === id ? [toPackEntry(manifest)] : [];
    });
};

export const readPackReadme = (dir: string) => {
  const file = path.join(dir, PACK_README_FILE);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
};
