import type { CSSProperties } from 'react';
import { Segments, type SegmentOption } from '@shared/components';
import { useLocalGraph } from '../hooks/use-local-graph';
import { sceneBox } from '../model/scene-box';
import { LinkGraphScene } from './link-graph-scene';
import '../links-view.css';

type LocalGraphProps = { kind: string; id: string; onOpen: (kind: string, id: string) => void };

const TITLE = 'Local graph';
const DEPTH_LABEL = 'Depth';
const EMPTY_TEXT = 'No links to other entities yet.';
const DEPTH_OPTIONS: SegmentOption<'1' | '2'>[] = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
];

export const LocalGraph = ({ kind, id, onOpen }: LocalGraphProps) => {
  const local = useLocalGraph(kind, id);
  const box = local.local ? sceneBox(local.local.graph, local.local.positions) : null;
  return (
    <section ref={local.setElement} className="bp-local-graph" data-open={local.isOpen ? '' : undefined} aria-label={TITLE}>
      <header>
        <button type="button" className="bp-local-graph-toggle" aria-expanded={local.isOpen} onClick={() => local.setOpen(!local.isOpen)}>
          {TITLE}
          {local.local && <span>{local.neighbourCount}</span>}
        </button>
        {local.isOpen && (
          <Segments label={DEPTH_LABEL} value={local.depth === 2 ? '2' : '1'} options={DEPTH_OPTIONS} className="bp-lg-segments" onChange={(value) => local.setDepth(Number(value))} />
        )}
      </header>
      {local.isOpen && (
        <div className="bp-local-graph-frame">
          {local.local && box && local.neighbourCount > 0 && (
            <LinkGraphScene
              className="bp-lg-small"
              graph={local.local.graph}
              positions={local.local.positions}
              visible={local.local.visible}
              tiers={null}
              focus={local.focus}
              selected={0}
              dragged={null}
              filterKey={String(local.depth)}
              viewBox={box.viewBox}
              style={{ '--bp-lg-font': `${box.font}px` } as CSSProperties}
              onHover={local.setHovered}
              onNodeClick={(position) => {
                const node = local.local?.graph.nodes[position];
                if (node && position !== 0) onOpen(node.kind, node.id);
              }}
            />
          )}
          {local.local && local.neighbourCount === 0 && <p className="bp-local-graph-empty">{EMPTY_TEXT}</p>}
        </div>
      )}
    </section>
  );
};
