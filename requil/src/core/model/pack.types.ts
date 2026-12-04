import type { Finding, ProjectPack } from './bundle.types';

export const PACK_ITEM_TYPES = ['kind', 'card', 'view', 'plugin', 'details', 'entity', 'pack'] as const;

export type PackItemType = (typeof PACK_ITEM_TYPES)[number];

export type PackItem = { type: PackItemType; id: string };

export type PackContents = {
  kinds: string[];
  cards: string[];
  views: string[];
  details: boolean;
  plugins: string[];
  sample_entities: number;
};

export type PackRequires = { kinds: string[] };

export type PackEntry = {
  id: string;
  name: string;
  description: string;
  version: string;
  tags: string[];
  contents: PackContents;
  requires: PackRequires;
  includes: string[];
};

export type PackInstallOptions = { samples: boolean; skipExisting: boolean };

export type PackInstallInput = { pack: string; samples?: boolean; skipExisting?: boolean; dryRun?: boolean };

export type PackTabGroup = { name: string; views: string[] };

export type PackInclude = ProjectPack & { installed: boolean };

export type PackPlan = {
  pack: ProjectPack;
  project: string;
  ready: boolean;
  refusal: string | null;
  missing: string[];
  conflicts: PackItem[];
  skipped: PackItem[];
  added: PackItem[];
  files: string[];
  includes: PackInclude[];
  tabGroups: PackTabGroup[];
};

export type PackInstallResult = { files: string[]; views: string[]; findings: Finding[] };

export type PackInstallResponse = { plan: PackPlan; result: PackInstallResult | null };
