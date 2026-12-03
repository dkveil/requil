import type { TemplateScope } from '@core/template';
import type { DocListConfig } from '@core/views';
import type { DocRuntime } from '../model/doc-runtime';
import { toDomClass } from '../model/dom-names';

type DocListProps = { list: DocListConfig; scope: TemplateScope; runtime: DocRuntime };

export const DocList = ({ list, scope, runtime }: DocListProps) => {
  const items = runtime.items(scope, list.items);
  if (!items.length) return null;
  return (
    <ul className={toDomClass(list.className)}>
      {items.map((item, index) => (
        <li key={index}>{runtime.text(list.text, item)}</li>
      ))}
    </ul>
  );
};
