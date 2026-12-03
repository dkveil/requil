import type { PackItem } from '@core/model';
import { groupPackItems } from '@core/packs';

type PackPlanGroupProps = { title: string; items: PackItem[]; tone?: 'problem' };

export const PackPlanGroup = ({ title, items, tone }: PackPlanGroupProps) =>
  items.length ? (
    <div className="bp-pack-plan-group" data-tone={tone}>
      <b>{title}</b>
      <ul>
        {groupPackItems(items).map((group) => (
          <li key={group.type}>
            <span>{group.label}</span> {group.ids.join(', ')}
          </li>
        ))}
      </ul>
    </div>
  ) : null;
