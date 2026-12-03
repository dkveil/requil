import { readList, readNumber, readPath } from '@core/data';
import type { Position } from '@core/model';
import type { EffectiveEntity, SwitchEngine, SwitchState } from '@core/switches';
import type { GraphNodeConfig, GraphViewConfig } from '@core/views';
import type { GraphItem, GraphNode } from './graph-model.types';

type BuildGraphNodesParams = {
  config: GraphViewConfig;
  engine: SwitchEngine;
  switchState: SwitchState;
  positions: Record<string, Position>;
};

export const nodeDomId = (config: GraphNodeConfig, id: string) => `${config.domPrefix}${id}`;

export const nodeConfigOf = (config: GraphViewConfig, kind: string): GraphNodeConfig | undefined =>
  config.nodes.find((node) => node.kind === kind);

export const visibleEntities = (engine: SwitchEngine, switchState: SwitchState, kind: string): EffectiveEntity[] =>
  engine.effective(switchState, kind).filter((entity) => engine.isOn(switchState, entity.data));

const hasHomePosition = (nodeConfig: GraphNodeConfig, entity: EffectiveEntity) =>
  typeof readPath(entity.data, nodeConfig.position.x) === 'number' && typeof readPath(entity.data, nodeConfig.position.y) === 'number';

const toNode = (nodeConfig: GraphNodeConfig, entity: EffectiveEntity, positions: Record<string, Position>): GraphNode => {
  const domId = nodeDomId(nodeConfig, entity.id);
  const home = { x: readNumber(entity.data, nodeConfig.position.x), y: readNumber(entity.data, nodeConfig.position.y) };
  const saved = positions[domId];
  return {
    domId,
    kind: entity.kind,
    id: entity.id,
    config: nodeConfig,
    data: entity.data,
    entity: entity.entity,
    addedBy: entity.addedBy,
    lists: entity.lists,
    home,
    position: saved ?? home,
    isPlaced: !!saved || hasHomePosition(nodeConfig, entity),
  };
};

export const buildGraphNodes = ({ config, engine, switchState, positions }: BuildGraphNodesParams): GraphNode[] =>
  config.nodes.flatMap((nodeConfig) =>
    visibleEntities(engine, switchState, nodeConfig.kind).map((entity) => toNode(nodeConfig, entity, positions)),
  );

export const nodeItems = (engine: SwitchEngine, switchState: SwitchState, node: GraphNode, list: string): GraphItem[] => {
  const items = node.lists[list] ?? readList(node.data, list).map((value) => ({ value }));
  return items.filter((item) => engine.isOn(switchState, item.value));
};
