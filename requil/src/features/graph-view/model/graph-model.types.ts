import type { Bundle, Entity, EntityData, Position } from '@core/model';
import type { SwitchEngine, SwitchState } from '@core/switches';
import type { GraphNodeConfig } from '@core/views';

export type GraphItem = { value: unknown; by?: string; removedBy?: string };

export type GraphNode = {
  domId: string;
  kind: string;
  id: string;
  config: GraphNodeConfig;
  data: EntityData;
  entity?: Entity;
  addedBy?: string;
  lists: Record<string, GraphItem[]>;
  home: Position;
  position: Position;
  isPlaced: boolean;
};

export type RefEdge = { kind: string; id: string; field: string; value: string; targetKind: string; isList: boolean; key: string };

export type EdgeSpec = {
  sourceId: string;
  sourceRow: string;
  rowAttribute: string;
  targetId: string;
  className?: string;
  by?: string;
  removedBy?: string;
  isLayout: boolean;
  ref?: RefEdge;
};

export type GraphLit = { features: ReadonlySet<string> | null; members: ReadonlyMap<string, string> | null };

export type GraphEnv = { bundle: Bundle; engine: SwitchEngine; switchState: SwitchState; lit: GraphLit };

export type EdgeShape = { d: string; cx: number; cy: number; className?: string; by?: string; refKey?: string; sourceId?: string; targetId?: string };
