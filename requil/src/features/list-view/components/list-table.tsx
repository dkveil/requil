import type { CSSProperties, KeyboardEvent } from 'react';
import type { ListViewConfig } from '@core/views';
import { CLEAR_FILTERS_LABEL } from '../list-view.constants';
import { listRowDomId } from '../model/list-row-dom-id';
import type { ListRow } from '../model/list-rows';
import { stageMarkOf } from '../model/row-stage-members';
import { nextSort, type ListSort } from '../model/sort-rows';
import { cn } from '@shared/lib/cn';
import { ListCell } from './list-cell';

type ListTableProps = {
  config: ListViewConfig;
  rows: ListRow[];
  stageMembers: ReadonlyMap<string, string> | null;
  sort: ListSort | null;
  selectedKey: string;
  hasFilters: boolean;
  onSort: (sort: ListSort | null) => void;
  onSelect: (key: string) => void;
  onOpenPage: (row: ListRow) => void;
  onClearFilters: () => void;
};

const SORT_MARKS = { asc: '▲', desc: '▼' } as const;

const ROW_SELECT_KEY = ' ';
const ROW_PAGE_KEY = 'Enter';

const ROW_STEP_BY_KEY: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

const ariaSort = (sort: ListSort | null, column: number) => {
  if (sort?.column !== column) return 'none';
  return sort.dir === 'asc' ? 'ascending' : 'descending';
};

export const ListTable = ({ config, rows, stageMembers, sort, selectedKey, hasFilters, onSort, onSelect, onOpenPage, onClearFilters }: ListTableProps) => {
  const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: ListRow, index: number) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === ROW_PAGE_KEY) {
      event.preventDefault();
      onOpenPage(row);
      return;
    }
    if (event.key === ROW_SELECT_KEY) {
      event.preventDefault();
      onSelect(row.key === selectedKey ? '' : row.key);
      return;
    }
    const step = ROW_STEP_BY_KEY[event.key];
    const target = step ? rows[index + step] : undefined;
    if (!target) return;
    event.preventDefault();
    onSelect(target.key);
    document.getElementById(listRowDomId(target.kind, target.id))?.focus();
  };
  return (
    <div className="bp-list-scroll">
      <table className="bp-list-table">
        <thead>
          <tr>
            {config.columns.map((column, index) => (
              <th key={`${column.label}-${index}`} aria-sort={ariaSort(sort, index)} className={cn(column.wide && 'bp-list-wide')}>
                <button type="button" onClick={() => onSort(nextSort(sort, index))}>
                  {column.label}
                  {sort?.column === index && <i>{SORT_MARKS[sort.dir]}</i>}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={row.key}
              id={listRowDomId(row.kind, row.id)}
              data-kind={row.kind}
              data-id={row.id}
              aria-selected={row.key === selectedKey}
              className={cn(!!row.addedBy && 'bp-list-added')}
              style={stageMembers?.has(row.key) ? ({ '--bp-lit': stageMembers.get(row.key) } as CSSProperties) : undefined}
              {...stageMarkOf(stageMembers, row.key)}
              tabIndex={0}
              onClick={() => onSelect(row.key === selectedKey ? '' : row.key)}
              onDoubleClick={() => {
                onSelect(row.key);
                onOpenPage(row);
              }}
              onKeyDown={(event) => handleRowKeyDown(event, row, rowIndex)}
            >
              {row.cells.map((cell, index) => (
                <ListCell key={index} column={config.columns[index]} text={cell} state={config.columns[index]?.field === config.common.state ? row.state : null} links={index ? undefined : row.links} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <div className="bp-list-empty" role="status">
          <p>{config.labels.empty}</p>
          {hasFilters && (
            <button type="button" className="bp-list-clear" onClick={onClearFilters}>
              {CLEAR_FILTERS_LABEL}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
