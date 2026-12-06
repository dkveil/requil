import type { TemplateScope } from '@core/template';
import type { DocStepsBlock } from '@core/views';
import type { DocRuntime } from '../model/doc-runtime';
import { toDomClass } from '../model/dom-names';

type StepsBlockProps = { block: DocStepsBlock; scope: TemplateScope; runtime: DocRuntime };

export const StepsBlock = ({ block, scope, runtime }: StepsBlockProps) => (
  <ol className={toDomClass(block.className)}>
    {runtime.items(scope, block.items).map((item, index) => (
      <li key={index} {...runtime.stageMark(item)}>
        <b>{runtime.text(block.title, item)}</b>
        {block.text && <span>{runtime.text(block.text, item)}</span>}
        {block.note && <em>{runtime.text(block.note, item)}</em>}
      </li>
    ))}
  </ol>
);
