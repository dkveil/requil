import type { Bundle, EntityData } from '@core/model';

export const EDGE_RELATIONS = ['ref', 'child', 'key', 'item', 'embed', 'when', 'unless', 'link', 'mention'] as const;

export type EdgeRelation = (typeof EDGE_RELATIONS)[number];

export type IndexNode = {
  kind: string;
  id: string;
  address: string;
  data: EntityData;
  file: string;
  notes?: string;
  owner?: string;
  ownerPath?: string;
};

export type IndexEmbedding = { owner: string; path: string; file: string; condition: string; summary: string };

export type IndexEntity = {
  address: string;
  kind: string;
  id: string;
  summary: string;
  state: string;
  condition: string;
  file: string;
  owner?: string;
  embeddings?: IndexEmbedding[];
};

export type IndexEdge = { from: string; path: string; rel: EdgeRelation; to: string; condition: string };

export type TreeRow = { address: string; depth: number; ancestors: string[]; children: string[] };

export type ImpactRow = { switch: string; group: string; target: string; text: string };

export type MentionSettings = { kinds: string[]; compoundOnly: boolean };

export type IndexSettings = { mentions: MentionSettings | null };

export type BrokenLinkReason = 'missing' | 'ambiguous' | 'alias-unknown' | 'item-missing';

export type BrokenLink = { from: string; path: string; target: string; reason: BrokenLinkReason; candidates: string[] };

export type ProjectIndex = {
  bundle: Bundle;
  nodes: IndexNode[];
  entities: IndexEntity[];
  byAddress: Map<string, IndexEntity>;
  edges: IndexEdge[];
  incoming: Map<string, IndexEdge[]>;
  outgoing: Map<string, IndexEdge[]>;
  tree: TreeRow[];
  treeByAddress: Map<string, TreeRow>;
  impact: ImpactRow[];
  brokenLinks: BrokenLink[];
  switchKind: string | null;
};
