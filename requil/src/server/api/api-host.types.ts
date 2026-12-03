import type { RegistryLocation } from '@server/registry';

export type ApiHost = {
  toolRoot: string;
  registry: RegistryLocation;
  refreshWatchRoots: () => void;
  loadModule?: (file: string) => Promise<unknown>;
};
