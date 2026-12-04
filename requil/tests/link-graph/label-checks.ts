import { focusLabels, type FocusLabel } from '@features/links-view/model/focus-labels';
import { matchFocus, neighbourhoodFocus } from '@features/links-view/model/graph-focus';
import { overlaps } from '@features/links-view/model/label-grid';
import { labelText } from '@features/links-view/model/label-tiers';
import type { LinkGraph, LinkGraphNode } from '@features/links-view/model/link-graph.types';
import type { LayoutPositions } from '@features/links-view/model/force-layout';
import { createRandom } from '@features/links-view/model/seeded-random';

type Check = { label: string; ok: boolean; detail?: string };

const DENSE_NEIGHBOURS = 60;
const CLUSTER_RADIUS = 70;
const LARGE_NODES = 3000;
const LARGE_SPREAD = 4000;
const LARGE_RUNS = 5;
const FRAME_BUDGET_MS = 16;

const check = (label: string, ok: boolean, detail = ''): Check => ({ label, ok, detail });

const nodeOf = (index: number, title: string, degree: number): LinkGraphNode => ({
  address: `item/n${index}`,
  kind: 'item',
  id: `n${index}`,
  group: 'item',
  title,
  shape: 'entity',
  color: '#888',
  degree,
  radius: degree > 1 ? 8 : 4,
  condition: '',
});

const graphOf = (nodes: LinkGraphNode[], edges: Array<[number, number]>): LinkGraph => {
  const neighbours = nodes.map(() => [] as number[]);
  edges.forEach(([source, target]) => {
    neighbours[source]?.push(target);
    neighbours[target]?.push(source);
  });
  return {
    nodes,
    edges: edges.map(([source, target]) => ({ source, target, type: 'reference' })),
    neighbours,
    indexOf: new Map(nodes.map((node, position) => [node.address, position])),
    groups: [],
    signature: String(nodes.length),
  };
};

const denseCluster = () => {
  const random = createRandom(3);
  const hub = nodeOf(0, 'Hub with a fairly long name that gets cut', DENSE_NEIGHBOURS);
  const nodes = [hub];
  const positions: LayoutPositions = { [hub.address]: [0, 0] };
  const edges: Array<[number, number]> = [];
  for (let index = 1; index <= DENSE_NEIGHBOURS; index += 1) {
    const node = nodeOf(index, `Neighbour number ${index} with a longer title`, 1);
    const angle = random() * Math.PI * 2;
    const distance = 20 + random() * CLUSTER_RADIUS;
    nodes.push(node);
    positions[node.address] = [Math.cos(angle) * distance, Math.sin(angle) * distance];
    edges.push([0, index]);
  }
  return { graph: graphOf(nodes, edges), positions };
};

const largeGraph = () => {
  const random = createRandom(9);
  const nodes = Array.from({ length: LARGE_NODES }, (_, index) => nodeOf(index, `Item ${index} of the large sample`, 1));
  const positions: LayoutPositions = Object.fromEntries(nodes.map((node) => [node.address, [random() * LARGE_SPREAD, random() * LARGE_SPREAD] as [number, number]]));
  return { graph: graphOf(nodes, []), positions };
};

const pairOverlaps = (labels: FocusLabel[]) => labels.reduce((count, label, index) => count + labels.slice(index + 1).filter((other) => overlaps(label.box, other.box)).length, 0);

export const main = async (): Promise<Check[]> => {
  const dense = denseCluster();
  const visible = new Uint8Array(dense.graph.nodes.length).fill(1);
  const focus = neighbourhoodFocus(dense.graph, 0, visible, true);
  const placed = focus ? focusLabels(dense.graph, dense.positions, focus, 1) : new Map<number, FocusLabel>();
  const labels = [...placed.values()];
  const hub = placed.get(0);
  const shortened = [...placed.entries()].filter(([position, label]) => label.text !== labelText(dense.graph.nodes[position]?.title ?? '')).length;
  const zoomedOut = focus ? focusLabels(dense.graph, dense.positions, focus, 2.2).size : 0;

  const large = largeGraph();
  const everyone = matchFocus(large.graph, large.graph.nodes.map((_, position) => position), new Uint8Array(LARGE_NODES).fill(1));
  const started = performance.now();
  let largePlaced = 0;
  for (let run = 0; run < LARGE_RUNS; run += 1) largePlaced = focusLabels(large.graph, large.positions, everyone, 1).size;
  const perRun = (performance.now() - started) / LARGE_RUNS;
  console.log(`focus labels: ${labels.length}/${DENSE_NEIGHBOURS + 1} placed in the dense cluster (${shortened} shortened), ${zoomedOut} when zoomed out; ${largePlaced}/${LARGE_NODES} in ${perRun.toFixed(1)} ms`);

  return [
    check('focus labels: no two placed labels overlap in a dense cluster', labels.length > 1 && pairOverlaps(labels) === 0, `${labels.length} labels, ${pairOverlaps(labels)} overlaps`),
    check('focus labels: the hovered node keeps its full label', !!hub && hub.text === labelText(dense.graph.nodes[0]?.title ?? ''), hub?.text ?? 'missing'),
    check('focus labels: labels that do not fit are skipped, fewer when zoomed out', labels.length < DENSE_NEIGHBOURS + 1 && zoomedOut <= labels.length && zoomedOut >= 1, `${labels.length} placed, ${zoomedOut} zoomed out`),
    check(`focus labels: ${LARGE_NODES} highlighted nodes placed within ${FRAME_BUDGET_MS} ms`, perRun < FRAME_BUDGET_MS && pairOverlaps([...focusLabels(large.graph, large.positions, everyone, 1).values()].slice(0, 400)) === 0, `${perRun.toFixed(1)} ms`),
  ];
};
