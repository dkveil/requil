import type { LayoutPositions } from './force-layout';
import type { GraphFocus } from './graph-focus';
import { createGrid, type Box } from './label-grid';
import { LABEL_FONT_PX, LABEL_LINE_HEIGHT, labelText } from './label-tiers';
import type { LinkGraph } from './link-graph.types';

export type FocusLabel = { text: string; isLeft: boolean; box: Box };

type Candidate = { text: string; isLeft: boolean };

type Mark = { position: number; x: number; y: number; radius: number; title: string };

export const FOCUS_LABEL_GAP = 4;

const SHORT_LABEL_CHARS = 16;
const CHAR_WIDTH = 0.6;
const PAD_X_PX = 4;
const PAD_Y_PX = 1;
const GRID_CELL_LINES = 4;

export const shortLabelText = (title: string) => (title.length > SHORT_LABEL_CHARS ? `${title.slice(0, SHORT_LABEL_CHARS - 1)}…` : title);

const candidatesOf = (title: string): Candidate[] => {
  const full = labelText(title);
  const short = shortLabelText(title);
  const texts = short === full ? [full] : [full, short];
  return texts.flatMap((text) => [
    { text, isLeft: false },
    { text, isLeft: true },
  ]);
};

const labelBox = (mark: Mark, candidate: Candidate, unit: number): Box => {
  const font = LABEL_FONT_PX * unit;
  const halfHeight = (font * LABEL_LINE_HEIGHT) / 2 + PAD_Y_PX * unit;
  const width = candidate.text.length * font * CHAR_WIDTH;
  const span = width + PAD_X_PX * unit * 2;
  const offset = mark.radius + FOCUS_LABEL_GAP;
  const left = candidate.isLeft ? mark.x - offset - span : mark.x + offset;
  return { left, top: mark.y - halfHeight, right: left + span, bottom: mark.y + halfHeight };
};

const discBox = (mark: Mark): Box => ({ left: mark.x - mark.radius, top: mark.y - mark.radius, right: mark.x + mark.radius, bottom: mark.y + mark.radius });

const marksOf = (graph: LinkGraph, positions: LayoutPositions, focus: GraphFocus): Mark[] =>
  focus.nodes.flatMap((position) => {
    const node = graph.nodes[position];
    const point = node ? positions[node.address] : null;
    return node && point ? [{ position, x: point[0], y: point[1], radius: node.radius, title: node.title }] : [];
  });

const priorityOrder = (graph: LinkGraph, focus: GraphFocus, marks: Mark[]) => {
  const rank = (mark: Mark) => (focus.primary.has(mark.position) ? 1 : 0);
  return [...marks].sort(
    (a, b) => rank(b) - rank(a) || (graph.nodes[b.position]?.degree ?? 0) - (graph.nodes[a.position]?.degree ?? 0) || a.position - b.position,
  );
};

export const focusLabels = (graph: LinkGraph, positions: LayoutPositions, focus: GraphFocus, unit: number): Map<number, FocusLabel> => {
  const labels = new Map<number, FocusLabel>();
  const grid = createGrid(LABEL_FONT_PX * unit * LABEL_LINE_HEIGHT * GRID_CELL_LINES);
  const marks = marksOf(graph, positions, focus);
  marks.forEach((mark) => grid.add(discBox(mark)));
  const anchor = focus.primary.size === 1 ? marks.find((mark) => focus.primary.has(mark.position)) : null;
  for (const mark of priorityOrder(graph, focus, marks)) {
    const isAnchor = mark === anchor;
    const full = labelText(mark.title);
    const placed = candidatesOf(mark.title)
      .filter((candidate) => !isAnchor || candidate.text === full)
      .map((candidate) => ({ ...candidate, box: labelBox(mark, candidate, unit) }))
      .find((label) => grid.isFree(label.box));
    const forced = { text: full, isLeft: false };
    const label = placed ?? (isAnchor ? { ...forced, box: labelBox(mark, forced, unit) } : null);
    if (!label) continue;
    grid.add(label.box);
    labels.set(mark.position, label);
  }
  return labels;
};
