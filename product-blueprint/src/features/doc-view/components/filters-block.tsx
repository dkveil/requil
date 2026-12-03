import type { TemplateScope } from '@core/template';
import type { DocFiltersBlock } from '@core/views';
import type { DocRuntime } from '../model/doc-runtime';
import { withVars } from '../model/doc-scope';
import { toDataAttribute, toDomClass } from '../model/dom-names';
import { countMatching } from '../model/filter-items';

const COUNT_VARIABLE = 'count';

type FiltersBlockProps = { block: DocFiltersBlock; scope: TemplateScope; runtime: DocRuntime };

export const FiltersBlock = ({ block, scope, runtime }: FiltersBlockProps) => {
  const items = runtime.items(scope, block.items);
  const active = runtime.filterValue(block.id);
  return (
    <div className={toDomClass(block.className)}>
      {block.options.map((option) => {
        const count = countMatching(runtime, items, block, option.value, option.all);
        const attributes = { [toDataAttribute(block.attribute)]: option.value };
        return (
          <button key={option.value} {...attributes} aria-pressed={active === option.value} onClick={() => runtime.onFilter(block.id, option.value)}>
            {runtime.text(option.label, withVars(scope, { [COUNT_VARIABLE]: count }))}
          </button>
        );
      })}
    </div>
  );
};
