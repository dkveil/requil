import type { Position } from '@core/model';
import type { AutoLayoutConfig } from '@core/views';

import { autoLayout, type Satellite } from './auto-layout';
import type { GraphNode } from './graph-model.types';
import { kindColumnsLayout } from './kind-columns-layout';

export type CardSize = { width: number; height: number };

type PlaceUnplacedParams = {
  nodes: GraphNode[];
  sizes: Record<string, CardSize>;
  links: [string, string][];
  neighbors: [string, string][];
  satellites: Satellite[];
  config: AutoLayoutConfig;
  snap: (value: number) => number;
  snapUp: (value: number) => number;
};

type Area = { left: number; top: number };

const MIN_COLUMN_HEIGHT_PX = 900;

const startOf = (placed: GraphNode[], sizes: Record<string, CardSize>, config: AutoLayoutConfig): Area => {
  if (!placed.length) return { left: config.left, top: config.top };
  const right = Math.max(...placed.map((node) => node.position.x + (sizes[node.domId]?.width ?? 0)));
  const top = Math.min(...placed.map((node) => node.position.y));
  return { left: right + config.gap, top };
};

export const groupByKind = (nodes: GraphNode[], ids: Set<string>) => {
  const groups = new Map<string, string[]>();
  for (const node of nodes) {
    if (!ids.has(node.domId)) continue;
    groups.set(node.kind, [...(groups.get(node.kind) ?? []), node.domId]);
  }
  return [...groups.values()];
};

type PackParams = { groups: string[][]; heightOf: (id: string) => number; area: Area; maxHeight: number; config: AutoLayoutConfig; snap: (value: number) => number };

const packColumns = ({ groups, heightOf, area, maxHeight, config, snap }: PackParams): Record<string, Position> => {
  const placed: Record<string, Position> = {};
  let column = 0;
  for (const group of groups) {
    let y = area.top;
    for (const id of group) {
      if (y > area.top && y + heightOf(id) > area.top + maxHeight) {
        column += 1;
        y = area.top;
      }
      placed[id] = { x: area.left + column * config.columnWidth, y: snap(y) };
      y = snap(y + heightOf(id) + config.gap);
    }
    column += 1;
  }
  return placed;
};

export const placeUnplaced = ({ nodes, sizes, links, neighbors, satellites, config, snap, snapUp }: PlaceUnplacedParams): Record<string, Position> => {
  const unplaced = new Set(nodes.filter((node) => !node.isPlaced).map((node) => node.domId));
  if (!unplaced.size) return {};
  const start = startOf(
    nodes.filter((node) => node.isPlaced),
    sizes,
    config,
  );
  const area = { left: snapUp(start.left), top: snap(start.top) };
  const heightOf = (id: string) => sizes[id]?.height ?? 0;
  if (config.mode === 'kinds') {
    return kindColumnsLayout({
      columns: groupByKind(nodes, unplaced),
      heights: Object.fromEntries([...unplaced].map((id) => [id, heightOf(id)])),
      links: neighbors.filter(([source, target]) => unplaced.has(source) && unplaced.has(target)),
      config: { ...config, ...area },
      snap,
    });
  }
  const treeLinks = links.filter(([parent, child]) => unplaced.has(parent) && unplaced.has(child));
  const treeSatellites = satellites
    .filter((satellite) => unplaced.has(satellite.id))
    .map((satellite) => ({ id: satellite.id, anchors: satellite.anchors.filter((anchor) => unplaced.has(anchor)) }));
  const treeIds = new Set([...treeLinks.flat(), ...treeSatellites.map((satellite) => satellite.id)]);
  const tree = treeIds.size
    ? autoLayout({ ids: [...treeIds], heights: Object.fromEntries([...treeIds].map((id) => [id, heightOf(id)])), links: treeLinks, satellites: treeSatellites, config: { ...config, ...area }, snap })
    : {};
  const treePositions = Object.entries(tree);
  const treeRight = treePositions.length ? Math.max(...treePositions.map(([, position]) => position.x)) + config.columnWidth : area.left;
  const treeHeight = treePositions.length ? Math.max(...treePositions.map(([id, position]) => position.y + heightOf(id))) - area.top : 0;
  const rest = new Set([...unplaced].filter((id) => !treeIds.has(id)));
  const packed = packColumns({
    groups: groupByKind(nodes, rest),
    heightOf,
    area: { left: treeRight, top: area.top },
    maxHeight: Math.max(treeHeight, MIN_COLUMN_HEIGHT_PX),
    config,
    snap,
  });
  return { ...tree, ...packed };
};
