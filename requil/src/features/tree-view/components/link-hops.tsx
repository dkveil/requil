import type { PointerEvent as ReactPointerEvent } from 'react';
import { useCanvas } from '@shared/components';
import type { TreeNode } from '../model/build-tree-nodes';
import type { JoinedLink } from '../model/joined-links';
import { useTreeViewContext, type ChipTrigger } from './tree-view-context';

type LinkHopsProps = { node: TreeNode; trigger: ChipTrigger };

type HopListProps = { title: string; links: JoinedLink[]; endOf: (link: JoinedLink) => TreeNode; trigger: ChipTrigger };

const PRIMARY_BUTTON = 0;

const withLabel = (text: string, label: string) => (label ? `${text} (${label})` : text);

const HopList = ({ title, links, endOf, trigger }: HopListProps) => {
  const { model, actions } = useTreeViewContext();
  const canvas = useCanvas();
  if (!links.length) return null;
  const handlePointerDown = (event: ReactPointerEvent, id: string) => {
    if (trigger !== 'press' || event.button !== PRIMARY_BUTTON) return;
    canvas.claimPointer(event);
    actions.jumpTo(id);
  };
  return (
    <>
      <h4>{title}</h4>
      {links.map((link) => {
        const end = endOf(link);
        return (
          <button
            key={link.via.id}
            className="bp-hop"
            data-hop={end.id}
            data-via={link.via.id}
            onPointerDown={(event) => handlePointerDown(event, end.id)}
            onClick={trigger === 'click' ? () => actions.jumpTo(end.id) : undefined}
          >
            {withLabel(model.indexLabel(end) || model.title(end), model.edgeLabel(link.via))}
          </button>
        );
      })}
    </>
  );
};

export const LinkHops = ({ node, trigger }: LinkHopsProps) => {
  const { model } = useTreeViewContext();
  const { graph, config } = model;
  if (!graph) return null;
  return (
    <>
      <HopList title={config.labels.leadsTo} links={graph.linksFrom(node.id)} endOf={(link) => link.to} trigger={trigger} />
      <HopList title={config.labels.reachedFrom} links={graph.linksTo(node.id)} endOf={(link) => link.from} trigger={trigger} />
    </>
  );
};
