import type { RelationsGroupModel } from '../model/details-model.types';
import { type DetailsActions, DetailsLink } from './details-link';

type RelationsGroupProps = { group: RelationsGroupModel; actions: DetailsActions };

export const RelationsGroup = ({ group, actions }: RelationsGroupProps) => (
  <div className="bp-relations-group" data-rel={group.rel} data-kind={group.kind}>
    <p className="bp-relations-head">
      <b>{group.heading}</b> <i>{group.relLabel}</i> <span>{group.total}</span>
    </p>
    <ul className="bp-links">
      {group.items.map((item, index) => (
        <li key={index} title={item.path}>
          {item.link ? <DetailsLink link={item.link} actions={actions} /> : <span className="bp-relations-plain">{item.text}</span>}
        </li>
      ))}
    </ul>
    {!!group.more && <p className="bp-relations-more">{group.more}</p>}
  </div>
);
