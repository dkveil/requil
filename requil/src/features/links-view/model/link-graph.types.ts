export type LinkNodeShape = 'entity' | 'feature' | 'concept' | 'stage';

export type LinkEdgeClass = 'reference' | 'hierarchy' | 'link' | 'mention';

export type LinkGraphNode = {
  address: string;
  kind: string;
  id: string;
  group: string;
  title: string;
  shape: LinkNodeShape;
  color: string;
  degree: number;
  radius: number;
  condition: string;
};

export type LinkGraphEdge = { source: number; target: number; type: LinkEdgeClass };

export type LinkGroup = { key: string; label: string; color: string; shape: LinkNodeShape; count: number };

export type LinkGraph = {
  nodes: LinkGraphNode[];
  edges: LinkGraphEdge[];
  neighbours: number[][];
  indexOf: Map<string, number>;
  groups: LinkGroup[];
  signature: string;
};
