import type { PageProperty } from '../model/page-model';
import { PageValue } from './page-value';

type PagePropertiesProps = { properties: PageProperty[]; onOpen: (kind: string, id: string) => void };

export const PageProperties = ({ properties, onOpen }: PagePropertiesProps) =>
  properties.length ? (
    <dl className="bp-page-properties">
      {properties.map((property) => (
        <div key={property.key} className="bp-page-property" data-field={property.key}>
          <dt title={property.description}>{property.label}</dt>
          <dd>
            <PageValue value={property.value} onOpen={onOpen} />
          </dd>
        </div>
      ))}
    </dl>
  ) : null;
