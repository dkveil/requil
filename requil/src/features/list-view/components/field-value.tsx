import type { FieldDef } from '@core/model';
import { childDef, isRecord, isSiblingItemRef } from '@core/data';
import { isMultiline, MarkdownText, WikiText } from '@features/details';
import { cn } from '@shared/lib/cn';
import { displayValue, type DisplayContext } from '../model/display-value';
import { RefLink } from './ref-link';

export type ItemMark = { by?: string; removedBy?: string };

type FieldValueProps = {
  context: DisplayContext;
  def: FieldDef | undefined;
  value: unknown;
  marks?: ItemMark[];
  readOnlyLabel: string;
  onNavigate: (kind: string, id: string) => void;
};

const markClass = (mark: ItemMark | undefined) => cn(!!mark?.removedBy && 'bp-list-removed', !!mark?.by && !mark.removedBy && 'bp-list-feature');

const objectColumns = (def: FieldDef | undefined, items: Record<string, unknown>[]) => {
  const declared = def?.type === 'object' ? Object.keys(def.fields) : [];
  const present = new Set(items.flatMap((item) => Object.keys(item)));
  return [...declared.filter((key) => present.has(key)), ...[...present].filter((key) => !declared.includes(key))];
};

export const FieldValue = ({ context, def, value, marks, readOnlyLabel, onNavigate }: FieldValueProps) => {
  const nested = (childDefinition: FieldDef | undefined, child: unknown) => (
    <FieldValue context={context} def={childDefinition} value={child} readOnlyLabel={readOnlyLabel} onNavigate={onNavigate} />
  );
  if (value == null) return null;
  if (def?.type === 'ref' && !isSiblingItemRef(def) && typeof value === 'string') {
    return <RefLink context={context} def={def} value={value} readOnlyLabel={readOnlyLabel} onNavigate={onNavigate} />;
  }
  if (Array.isArray(value)) {
    const itemDef = def?.type === 'list' ? def.of : def?.type === 'children' ? ({ type: 'ref', kind: def.kind } as const) : undefined;
    const objects = value.filter(isRecord);
    if (objects.length && objects.length === value.length) {
      const columns = objectColumns(itemDef, objects);
      return (
        <table className="bp-list-subtable">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {objects.map((item, index) => (
              <tr key={index} className={markClass(marks?.[index])}>
                {columns.map((column) => (
                  <td key={column}>{nested(childDef(itemDef, column), item[column])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    return (
      <ul className="bp-list-values">
        {value.map((item, index) => (
          <li key={index} className={markClass(marks?.[index])}>
            {nested(itemDef, item)}
          </li>
        ))}
      </ul>
    );
  }
  if (isRecord(value)) {
    return (
      <dl className="bp-list-object">
        {Object.entries(value).map(([key, item]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{nested(def?.type === 'map' ? def.of : childDef(def, key), item)}</dd>
          </div>
        ))}
      </dl>
    );
  }
  const text = displayValue(context, def, value);
  if (def?.type === 'text' && typeof value === 'string') {
    const Tag = isMultiline(text) ? 'div' : 'span';
    return (
      <Tag className="bp-list-text">
        <MarkdownText text={text} onOpen={onNavigate} />
      </Tag>
    );
  }
  return (
    <span className={cn(def?.type === 'text' && 'bp-list-text')}>
      {typeof value === 'string' ? <WikiText text={text} onOpen={onNavigate} /> : text}
    </span>
  );
};
