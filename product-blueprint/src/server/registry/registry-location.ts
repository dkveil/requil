import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REGISTRY_ENV = 'BLUEPRINT_REGISTRY';

const DEFAULT_REGISTRY_RELATIVE_PATH = '../projects/registry.yaml';

export const resolveRegistryPath = (toolRoot: string) => {
  const fromEnv = process.env[REGISTRY_ENV];
  if (fromEnv) return path.resolve(process.cwd(), fromEnv);
  return path.resolve(toolRoot, DEFAULT_REGISTRY_RELATIVE_PATH);
};

export const resolveTemplatesRoot = (toolRoot: string) => path.resolve(toolRoot, 'templates');

export const resolveToolRoot = () => fileURLToPath(new URL('../../../', import.meta.url));
