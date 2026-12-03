import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REGISTRY_ENV = 'REQUIL_REGISTRY';

const EXAMPLES_REGISTRY_RELATIVE_PATH = '../examples/registry.yaml';
const WORKSPACE_REGISTRY_RELATIVE_PATH = '../projects/registry.local.yaml';
const PROJECT_TEMPLATES_RELATIVE_PATH = '../templates/projects';
const PACKS_RELATIVE_PATH = '../templates/packs';
const LOCAL_SUFFIX = '.local';

export type RegistryLocation = { files: string[]; writeFile: string; preferredWriteFile: string | null };

export const localRegistryPath = (registryPath: string) => {
  const extension = path.extname(registryPath);
  return `${registryPath.slice(0, registryPath.length - extension.length)}${LOCAL_SUFFIX}${extension}`;
};

export const registryAt = (registryPath: string): RegistryLocation => {
  const local = localRegistryPath(registryPath);
  return { files: [registryPath, local], writeFile: registryPath, preferredWriteFile: local };
};

export const resolveRegistry = (toolRoot: string): RegistryLocation => {
  const fromEnv = process.env[REGISTRY_ENV];
  if (fromEnv) return registryAt(path.resolve(process.cwd(), fromEnv));
  const workspace = path.resolve(toolRoot, WORKSPACE_REGISTRY_RELATIVE_PATH);
  return { files: [path.resolve(toolRoot, EXAMPLES_REGISTRY_RELATIVE_PATH), workspace], writeFile: workspace, preferredWriteFile: null };
};

export const registryWriteFile = ({ writeFile, preferredWriteFile }: RegistryLocation) =>
  preferredWriteFile && fs.existsSync(preferredWriteFile) ? preferredWriteFile : writeFile;

export const registryWorkspaceDir = (registry: RegistryLocation) => path.dirname(registryWriteFile(registry));

export const resolveTemplatesRoot = (toolRoot: string) => path.resolve(toolRoot, PROJECT_TEMPLATES_RELATIVE_PATH);

export const resolvePacksRoot = (toolRoot: string) => path.resolve(toolRoot, PACKS_RELATIVE_PATH);

export const resolveToolRoot =() => fileURLToPath(new URL('../../../', import.meta.url));
