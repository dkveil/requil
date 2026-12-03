import type { TemplateScope } from '@core/template';
import type { DocTableConfig } from '@core/views';
import type { DocRuntime } from '../model/doc-runtime';
import { toDomClass } from '../model/dom-names';
import { classFromValue } from '../model/field-labels';
import { DocParts } from './doc-parts';

type DocTableProps = { table: DocTableConfig; scope: TemplateScope; runtime: DocRuntime };

export const DocTable = ({ table, scope, runtime }: DocTableProps) => {
  const rows = runtime.items(scope, table.items);
  if (!rows.length) return null;
  const hasHeader = table.columns.some((column) => column.header);
  return (
    <table className={toDomClass(table.className)}>
      {hasHeader && (
        <thead>
          <tr>
            {table.columns.map((column, index) => (
              <th key={index}>{column.header}</th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={rowIndex} className={table.rowClass && toDomClass(classFromValue(table.rowClass, runtime.value(row, table.rowClass.field)))}>
            {table.columns.map((column, index) => (
              <td key={index}>
                <DocParts parts={column.cell} scope={row} runtime={runtime} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
