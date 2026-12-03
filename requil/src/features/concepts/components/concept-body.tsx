import { SwitchGroup, type SwitchesGroupView, type SwitchesPanelHandlers } from '@features/switches';

type ConceptBodyProps = { id?: string; groups: SwitchesGroupView[]; detailsText: string; handlers: SwitchesPanelHandlers };

export const ConceptBody = ({ id, groups, detailsText, handlers }: ConceptBodyProps) => (
  <div id={id} className="bp-concept-body">
    {groups.map((group) => (
      <SwitchGroup key={group.name} group={group} detailsText={detailsText} handlers={handlers} />
    ))}
  </div>
);
