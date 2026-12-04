import { useEffect, useMemo, useRef, useState } from 'react';
import { createForceLayout, type LayoutPositions } from '../model/force-layout';
import type { LinkGraph } from '../model/link-graph.types';

type SavedLayout = { signature: string; positions: LayoutPositions } | null;

type UseGraphLayoutParams = {
  graph: LinkGraph | null;
  saved: SavedLayout;
  pins: LayoutPositions;
  onDone: (layout: { signature: string; positions: LayoutPositions }) => void;
};

type LayoutState = { signature: string; positions: LayoutPositions } | null;

const SLICE_BUDGET_MS = 8;
const TICKS_PER_CHECK = 4;

const isComplete = (graph: LinkGraph, saved: SavedLayout) =>
  !!saved && saved.signature === graph.signature && graph.nodes.every((node) => !!saved.positions[node.address]);

const nextFrame = (run: () => void) => {
  const channel = new MessageChannel();
  channel.port1.onmessage = run;
  channel.port2.postMessage(null);
  return () => {
    channel.port1.onmessage = null;
  };
};

export const useGraphLayout = ({ graph, saved, pins, onDone }: UseGraphLayoutParams) => {
  const [computed, setComputed] = useState<LayoutState>(null);
  const [progress, setProgress] = useState(0);
  const inputs = useRef({ saved, pins, onDone });
  inputs.current = { saved, pins, onDone };
  const isSavedComplete = !!graph && isComplete(graph, saved);
  const needsRun = !!graph && !isSavedComplete && computed?.signature !== graph.signature;

  useEffect(() => {
    if (!graph || !needsRun) return;
    const { saved: previous, pins: pinned } = inputs.current;
    const ids = graph.nodes.map((node) => node.address);
    const links = graph.edges.map((edge) => [edge.source, edge.target] as const);
    const layout = createForceLayout({ ids, links, seed: graph.signature, previous: previous?.positions, pinned });
    let cancel: () => void = () => undefined;
    const slice = () => {
      const started = performance.now();
      while (performance.now() - started < SLICE_BUDGET_MS) {
        if (layout.tick(TICKS_PER_CHECK)) break;
      }
      if (layout.isDone()) {
        const result = { signature: graph.signature, positions: layout.positions() };
        setComputed(result);
        inputs.current.onDone(result);
        return;
      }
      setProgress(layout.progress());
      cancel = nextFrame(slice);
    };
    setProgress(0);
    cancel = nextFrame(slice);
    return () => cancel();
  }, [graph, needsRun]);

  const positions = useMemo(() => {
    if (!graph) return null;
    if (isSavedComplete) return saved?.positions ?? null;
    return computed?.signature === graph.signature ? computed.positions : null;
  }, [graph, isSavedComplete, saved, computed]);

  return { positions, isArranging: !!graph && !positions, progress };
};
