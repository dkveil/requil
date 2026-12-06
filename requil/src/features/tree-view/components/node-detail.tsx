import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { useFloatingPanel } from '@features/floating-panels';
import { LinkIcons } from '@shared/components';
import type { TreeNode } from '../model/build-tree-nodes';
import type { VisibleEntry } from '../model/tree-structure';
import { WHO_SEPARATOR } from '../model/tree-who';
import { HopButton } from './hop-button';
import { LinkHops } from './link-hops';
import { NodeStepActions } from './node-step-actions';
import { PlanAction } from './plan-action';
import { BuiltMark, PlanBadge } from './plan-marks';
import { StepContent } from './step-content';
import { TemporaryChip } from './temporary-chip';
import { useTreeViewContext } from './tree-view-context';

type NodeDetailProps = { entry: VisibleEntry | null };

const NODE_DETAIL_PANEL_ID = 'node-detail';

const withLabel = (text: string, label: string) => (label ? `${text} (${label})` : text);

const joinParts = (parts: ReactNode[]) =>
  parts.map((part, index) => (
    <Fragment key={index}>
      {index > 0 && WHO_SEPARATOR}
      {part}
    </Fragment>
  ));

export const NodeDetail = ({ entry }: NodeDetailProps) => {
  const { model, actions } = useTreeViewContext();
  const { panelRef, handleProps } = useFloatingPanel(NODE_DETAIL_PANEL_ID);
  if (!entry) return <aside id="bp-node-detail" hidden ref={panelRef} />;
  const { node, parent } = entry;
  const { labels } = model.config;
  const children = model.visibleChildren(node);
  const childText = (child: TreeNode) => (model.isRef(child) ? model.anchorName(model.gotoOf(child)) : model.title(child));
  const kindParts: ReactNode[] = [
    ...(model.config.variant ? [model.variantLabel(model.variantOf(node))] : []),
    ...(model.config.group ? [<b>{model.nodeGroup(node).name}</b>] : []),
    ...(model.hasCaption(node) ? [model.caption(node)] : []),
  ];
  return (
    <aside id="bp-node-detail" ref={panelRef}>
      <header style={{ '--app': model.nodeColor(node) } as CSSProperties} {...handleProps}>
        <div>
          <span className="bp-kind">{joinParts(kindParts)}</span>
          <h2>
            {model.title(node)}
            <BuiltMark node={node} />
          </h2>
          {model.canPlanArea(node) ? <PlanAction node={node} /> : <PlanBadge node={node} />}
          <TemporaryChip node={node} />
        </div>
        <LinkIcons links={model.linksOf(node)} size={14} />
        <button id="bp-node-detail-close" title={labels.close} aria-label={labels.closeAria} onClick={() => actions.selectNode(node.id)}>
          &times;
        </button>
      </header>
      <div className="bp-body bp-step-detail">
        <StepContent node={node} trigger="click" />
        {parent && (
          <>
            <h4>{labels.from}</h4>
            <HopButton node={parent} text={withLabel(model.title(parent), model.edgeLabel(node))} />
          </>
        )}
        {children.length > 0 && (
          <>
            <h4>{labels.to}</h4>
            {children.map((child) => (
              <HopButton key={child.id} node={child} text={withLabel(childText(child), model.edgeLabel(child))} />
            ))}
          </>
        )}
        <LinkHops node={node} trigger="click" />
        <NodeStepActions node={node} />
      </div>
    </aside>
  );
};
