import { cn } from '@shared/lib/cn';

import type { RelationsSection } from '../model/details-model.types';
import type { DetailsActions } from './details-link';
import { RelationsGroup } from './relations-group';
import '../details-relations.css';

type RelationsBlockProps = { title: string; sections: RelationsSection[]; actions: DetailsActions };

export const RelationsBlock = ({ title, sections, actions }: RelationsBlockProps) => (
  <section className="bp-relations">
    <h3>{title}</h3>
    {sections.map((section) => (
      <div key={section.title} className={cn('bp-relations-section', section.isWeak && 'bp-relations-weak')}>
        <h4>{section.title}</h4>
        {section.groups.map((group) => (
          <RelationsGroup key={`${group.rel}/${group.kind}/${group.relLabel}`} group={group} actions={actions} />
        ))}
      </div>
    ))}
  </section>
);
