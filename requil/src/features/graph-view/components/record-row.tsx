import { readPath, readText } from '@core/data';
import type { RowsConfig } from '@core/views';
import { originProps } from '../model/graph-classes';
import type { GraphEnv, GraphItem, GraphNode } from '../model/graph-model.types';
import { itemScope, renderText } from '../model/node-text';

type RecordRowProps = { env: GraphEnv; node: GraphNode; rows: RowsConfig; item: GraphItem };

export const RecordRow = ({ env, node, rows, item }: RecordRowProps) => {
  const scope = itemScope(env.bundle, node, rows.list, item.value);
  const badge = rows.badges.find((candidate) => !!readPath(item.value, candidate.field));
  const values = rows.values ? readPath(item.value, rows.values.field) : null;
  const keyAttribute = { [`data-${rows.keyAttribute}`]: readText(item.value, rows.key) };
  return (
    <li {...originProps(item, env.litSwitch)} {...keyAttribute}>
      {rows.columns.map((column, index) => {
        const Tag = column.tag;
        return <Tag key={index}>{renderText(env.bundle, scope, column.text)}</Tag>;
      })}
      {badge ? <em>{badge.text}</em> : null}
      {Array.isArray(values) && rows.values ? <small>{values.map(String).join(rows.values.separator)}</small> : null}
    </li>
  );
};
