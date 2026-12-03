import type { KindDef } from '@core/model';
import type { DisplayContext } from '../model/display-value';
import { isShortField } from '../model/is-short-field';
import type { ListRow } from '../model/list-rows';
import { FieldValue } from './field-value';

type DetailsFieldsProps = {
  context: DisplayContext;
  kind: KindDef;
  row: ListRow;
  hiddenKeys: string[];
  readOnlyLabel: string;
  onNavigate: (kind: string, id: string) => void;
};

const isEmpty = (value: unknown) => value == null || value === '' || (Array.isArray(value) && !value.length);

export const DetailsFields = ({ context, kind, row, hiddenKeys, readOnlyLabel, onNavigate }: DetailsFieldsProps) => {
  const headings = new Map((kind.sections ?? []).map((section) => [section.field, section.heading]));
  const skipped = new Set([...hiddenKeys, ...(kind.idField ? [kind.idField] : [])]);
  const entries = Object.entries(row.data).filter(([key, value]) => !skipped.has(key) && (!isEmpty(value) || !!row.lists[key]?.length));
  const shortEntries = entries.filter(([key, value]) => !row.lists[key] && isShortField(kind.fields[key], value));
  const blockEntries = entries.filter((entry) => !shortEntries.includes(entry));
  const renderValue = (key: string, value: unknown) => {
    const list = row.lists[key];
    const shown = list ? list.map((item) => item.value) : value;
    const marks = list?.map(({ by, removedBy }) => ({ by, removedBy }));
    return <FieldValue context={context} def={kind.fields[key]} value={shown} marks={marks} readOnlyLabel={readOnlyLabel} onNavigate={onNavigate} />;
  };
  return (
    <>
      {!!shortEntries.length && (
        <dl className="bp-list-grid">
          {shortEntries.map(([key, value]) => (
            <div key={key} className="bp-list-grid-row" data-field={key}>
              <dt title={kind.fields[key]?.description}>{headings.get(key) ?? key}</dt>
              <dd>{renderValue(key, value)}</dd>
            </div>
          ))}
        </dl>
      )}
      {blockEntries.map(([key, value]) => (
        <section key={key} className="bp-list-field" data-field={key}>
          <h3 title={kind.fields[key]?.description}>{headings.get(key) ?? key}</h3>
          {renderValue(key, value)}
        </section>
      ))}
    </>
  );
};
