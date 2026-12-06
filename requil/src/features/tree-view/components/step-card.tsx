import type { CSSProperties } from 'react';
import { LinkIcons } from '@shared/components';
import { cn } from '@shared/lib/cn';
import type { TreeNode } from '../model/build-tree-nodes';
import type { CardPosition } from '../model/layout-full';
import { readValue } from '../model/read-value';
import { planAttributes, planStyle } from '../model/plan-props';
import { outsideProps } from '../model/spotlight';
import { WHO_SEPARATOR, whoParts } from '../model/tree-who';
import { LinkHops } from './link-hops';
import { PlanAction } from './plan-action';
import { EdgeBadges } from './edge-badges';
import { BuiltMark } from './plan-marks';
import { temporaryAttributes } from '../model/temporary-text';
import { StepContent } from './step-content';
import { useTreeViewContext } from './tree-view-context';

type StepCardProps = { node: TreeNode; position: CardPosition | undefined };

export const StepCard = ({ node, position }: StepCardProps) => {
  const { model, spot, exits, marks } = useTreeViewContext();
  const { config } = model;
  const plan = model.planOf(node);
  const outside = { ...outsideProps(spot, node.id), ...planAttributes(marks, plan, node.id), ...temporaryAttributes(model.temporaryOf(node)) };
  const placement = position ? { left: position.left, top: position.top } : {};
  if (model.isRef(node)) {
    return (
      <article className="bp-step bp-ref" data-node={node.id} data-goto={model.gotoOf(node)} style={placement} {...outside}>
        <div className="bp-who">{config.labels.transition}</div>
        <h3>{model.anchorName(model.gotoOf(node))}</h3>
        <p>{model.text(node)}</p>
      </article>
    );
  }
  const isOutside = model.isOutside(node);
  const hasScreen = !!config.screen && !!readValue(node.data, config.screen.field);
  const condition = model.conditionOf(node.data);
  const style: CSSProperties = { ...({ '--app': model.nodeColor(node) } as CSSProperties), ...planStyle(marks, plan, node.id), ...placement };
  const className = cn(
    'bp-step',
    !!config.variant && `bp-k-${model.variantOf(node)}`,
    isOutside && 'bp-outside',
    hasScreen && 'bp-has-screen',
    !!condition && 'bp-feature',
  );
  return (
    <article className={className} data-node={node.id} data-feature={condition || undefined} data-bp-exit={exits.has(node.id) ? '' : undefined} style={style} {...outside}>
      <EdgeBadges node={node} />
      <div className="bp-who">
        <BuiltMark node={node} />
        {isOutside && <b className="bp-app">{model.nodeGroup(node).name}</b>}
        {whoParts(model, node).join(WHO_SEPARATOR)}
      </div>
      <LinkIcons className="bp-card-links" links={model.linksOf(node)} />
      <h3>{model.title(node)}</h3>
      <StepContent node={node} trigger="press" />
      <LinkHops node={node} trigger="press" />
      {marks.isOn && <PlanAction node={node} />}
    </article>
  );
};
