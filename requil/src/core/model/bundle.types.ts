import type { ImporterRef } from './plugin.types';

export type FindingLevel = 'error' | 'warning';

export type Finding = {
  level: FindingLevel;
  code: string;
  message: string;
  file?: string;
  kind?: string;
  id?: string;
  path?: string;
};

export type EnumValue = { value: string; label?: string };

type FieldBase = { required?: boolean; description?: string; export?: boolean };

export type RefOptions = {
  kind?: string;
  kinds?: string[];
  item?: string;
  by?: string;
  also?: string[];
  separator?: string;
  loose?: boolean;
  parent?: boolean;
};

export type FieldDef =
  | (FieldBase & { type: 'string' | 'text' | 'number' | 'boolean' | 'url' | 'any' })
  | (FieldBase & { type: 'enum'; values: EnumValue[] })
  | (FieldBase & { type: 'ref' } & RefOptions)
  | (FieldBase & { type: 'list'; of: FieldDef })
  | (FieldBase & { type: 'object'; fields: Record<string, FieldDef>; open?: boolean })
  | (FieldBase & { type: 'map'; of: FieldDef; keys?: { kind: string } })
  | (FieldBase & { type: 'children'; kind: string })
  | (FieldBase & { type: 'embed'; kind: string });

export type SectionDef = { field: string; heading: string; type: 'list' | 'text' };

export type KindDef = {
  id: string;
  name: string;
  plural?: string;
  description?: string;
  idField: string | false;
  idFrom?: string;
  summary?: string | string[];
  fields: Record<string, FieldDef>;
  sections?: SectionDef[];
  body?: string;
  open?: boolean;
};

export type EntityData = Record<string, unknown>;

export type Entity = {
  id: string;
  kind: string;
  data: EntityData;
  file: string;
  notes?: string;
  origin?: string;
};

export type ProjectUse = { as: string; path: string };

export type ConditionKeys = { when: string; unless: string };

export type IndexMentionsConfig = { kinds: string[]; compoundOnly?: boolean };

export type ProjectIndexConfig = { mentions?: IndexMentionsConfig };

export type TrackedRepo = { id: string; role?: string; path?: string; url?: string; branch?: string; mapped?: string };

export const DEFAULT_REPO_BRANCH = 'main';

export type ProjectPack = { id: string; version: string };

export type ProjectConfig = {
  id: string;
  name: string;
  description?: string;
  conditions?: Partial<ConditionKeys>;
  uses?: ProjectUse[];
  plugins?: string[];
  views?: string[];
  index?: ProjectIndexConfig;
  importers?: ImporterRef[];
  repos?: TrackedRepo[];
  packs?: ProjectPack[];
};

export type ViewDef = { id: string; name: string; type: string; tabGroup?: string } & Record<string, unknown>;

export const CONCEPT_STATUSES = ['draft', 'accepted', 'in-progress', 'done'] as const;

export type ConceptStatus = (typeof CONCEPT_STATUSES)[number];

export type ConceptStage = { id: string; name: string; features: string[]; summary?: string; notes?: string };

export type ConceptDef = {
  id: string;
  name: string;
  status: ConceptStatus;
  color?: string;
  group?: string;
  summary?: string;
  order?: number;
  features: string[];
  stages?: ConceptStage[];
};

export type LinkedProject = {
  alias: string;
  root: string;
  project: ProjectConfig;
  kinds: Record<string, KindDef>;
  entities: Record<string, Entity[]>;
};

export type Bundle = {
  root: string;
  project: ProjectConfig;
  conditions: ConditionKeys;
  kinds: Record<string, KindDef>;
  entities: Record<string, Entity[]>;
  views: ViewDef[];
  switchesConfig: unknown;
  detailsConfig: unknown;
  exports: Record<string, unknown>;
  concepts: ConceptDef[];
  linked: Record<string, LinkedProject>;
  findings: Finding[];
};

export type ProjectFiles = Record<string, string>;

export type EntityPatch = {
  set?: Record<string, unknown>;
  unset?: string[];
  sections?: Record<string, string | string[] | null>;
};

export const COMMON_STATES = ['built', 'planned', 'concept'] as const;

export type CommonState = (typeof COMMON_STATES)[number];

export type Evidence = { repo?: string; file?: string; commit?: string; endpoint?: string; note?: string };

export const DEFAULT_CONDITION_KEYS: ConditionKeys = { when: 'when', unless: 'unless' };
