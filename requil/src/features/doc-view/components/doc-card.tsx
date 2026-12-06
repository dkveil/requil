import type { TemplateScope } from '@core/template';
import type { DocCardsBlock } from '@core/views';
import type { DocRuntime } from '../model/doc-runtime';
import { toDomClass } from '../model/dom-names';
import { classFromValue, toText } from '../model/field-labels';
import { DocBadge } from './doc-badge';
import { DocLinks } from './doc-links';
import { DocList } from './doc-list';
import { DocTable } from './doc-table';

type DocCardProps = { block: DocCardsBlock; scope: TemplateScope; runtime: DocRuntime };

const hasValue = (value: unknown) => (Array.isArray(value) ? value.length > 0 : !!toText(value));

export const DocCard = ({ block, scope, runtime }: DocCardProps) => {
  const { tag, links, classFrom } = block;
  const tagValue = tag && toText(runtime.value(scope, tag.field));
  const linksValue = links && runtime.value(scope, links.field);
  return (
    <article className={toDomClass(block.className, classFrom && classFromValue(classFrom, runtime.value(scope, classFrom.field)))} {...runtime.stageMark(scope)}>
      <header>
        <h2>
          {tag && <span className={toDomClass(tag.className)}>{tag.map[tagValue ?? ''] ?? tag.fallback}</span>}
          {runtime.text(block.title, scope)}
        </h2>
        {block.badge && <DocBadge badge={block.badge} scope={scope} runtime={runtime} />}
      </header>
      {block.text && <p>{runtime.text(block.text, scope)}</p>}
      {links && hasValue(linksValue) && (
        <div className={toDomClass(links.className)}>
          {links.prefix}
          <DocLinks value={linksValue} separator={links.separator} runtime={runtime} />
        </div>
      )}
      {block.table && <DocTable table={block.table} scope={scope} runtime={runtime} />}
      {block.list && <DocList list={block.list} scope={scope} runtime={runtime} />}
    </article>
  );
};
