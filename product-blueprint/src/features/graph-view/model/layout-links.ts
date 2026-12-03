import type { Satellite } from './auto-layout';
import type { EdgeSpec, GraphNode } from './graph-model.types';

export const treeLinks = (specs: EdgeSpec[]): [string, string][] =>
  specs
    .filter((spec) => spec.isLayout && !spec.removedBy && spec.sourceId !== spec.targetId)
    .map((spec) => [spec.targetId, spec.sourceId]);

export const neighborLinks = (specs: EdgeSpec[]): [string, string][] =>
  specs.filter((spec) => !spec.removedBy && spec.sourceId !== spec.targetId).map((spec) => [spec.sourceId, spec.targetId]);

const anchorOf = (spec: EdgeSpec, id: string): string[] => {
  if (spec.targetId === id && spec.sourceId !== id) return [spec.sourceId];
  if (spec.sourceId === id && spec.targetId !== id) return [spec.targetId];
  return [];
};

export const satellitesOf = (nodes: GraphNode[], specs: EdgeSpec[]): Satellite[] =>
  nodes
    .filter((node) => node.config.layout === 'satellite')
    .map((node) => ({ id: node.domId, anchors: specs.flatMap((spec) => anchorOf(spec, node.domId)) }));
