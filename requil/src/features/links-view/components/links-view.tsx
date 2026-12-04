import type { ViewProps } from '@core/model';
import { Canvas } from '@shared/components';
import { useLinksView } from '../hooks/use-links-view';
import { LinkGraphScene } from './link-graph-scene';
import { LinksLegend } from './links-legend';
import { LinksToolbar } from './links-toolbar';
import '../links-view.css';

const HOME = { x: 0, y: 0, z: 1 };
const PERCENT = 100;
const SMALL_GRAPH_NODES = 40;

const homeView = () => (typeof window === 'undefined' ? HOME : { x: window.innerWidth / 2, y: window.innerHeight / 2, z: 1 });

export const LinksView = ({ view }: ViewProps) => {
  const links = useLinksView(view);
  const { config, graph, state, actions } = links;
  if (!config) {
    return (
      <section className="bp-shell-message" role="alert">
        <h2>{view.name}</h2>
        <p>Invalid link graph configuration: {links.error}</p>
      </section>
    );
  }
  const toolbar = (
    <LinksToolbar
      labels={config.labels}
      search={state.search}
      matchCount={links.matches.length}
      depth={state.depth}
      hasSelection={links.selected != null}
      pinCount={Object.keys(state.pins).length}
      onSearch={actions.setSearch}
      onDepth={actions.setDepth}
      onUnpinAll={actions.unpinAll}
    />
  );
  const overlay = (
    <>
      {graph && graph.groups.length > 0 && (
        <LinksLegend
          title={config.labels.legend}
          groups={graph.groups}
          hidden={state.hidden}
          isOpen={state.legend}
          onToggleOpen={() => links.update({ legend: !state.legend })}
          onToggleGroup={actions.toggleGroup}
        />
      )}
      {graph && !graph.nodes.length && <p className="bp-lg-note">{config.labels.empty}</p>}
      {links.isArranging && graph && graph.nodes.length > 0 && (
        <p className="bp-lg-note" role="status">
          {config.labels.arranging} {Math.round(links.progress * PERCENT)}%
        </p>
      )}
    </>
  );
  return (
    <Canvas ref={links.canvas} viewKey={view.id} home={homeView()} toolbar={toolbar} overlay={overlay}>
      {graph && links.drawn && (
        <LinkGraphScene
          svgRef={links.svg}
          graph={graph}
          positions={links.drawn}
          visible={links.visible}
          tiers={links.tiers}
          focus={links.focus}
          selected={links.selected}
          dragged={links.dragged}
          filterKey={links.filterKey}
          labelUnit={links.labelUnit}
          className={links.visibleCount <= SMALL_GRAPH_NODES ? 'bp-lg-few' : undefined}
          onHover={links.setHovered}
          onNodePointerDown={(position, event) => {
            const node = graph.nodes[position];
            const point = node ? links.drawn?.[node.address] : null;
            if (point) links.startDrag(position, point, event);
          }}
        />
      )}
    </Canvas>
  );
};
