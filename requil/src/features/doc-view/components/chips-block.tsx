import type { TemplateScope } from '@core/template';
import type { DocChipsBlock } from '@core/views';
import type { DocRuntime } from '../model/doc-runtime';
import { toDomClass } from '../model/dom-names';
import { DocParts } from './doc-parts';

type ChipsBlockProps = { block: DocChipsBlock; scope: TemplateScope; runtime: DocRuntime };

export const ChipsBlock = ({ block, scope, runtime }: ChipsBlockProps) => (
  <div className={toDomClass(block.className)}>
    {runtime.items(scope, block.items).map((item, index) => (
      <span key={index}>
        <DocParts parts={block.parts} scope={item} runtime={runtime} />
      </span>
    ))}
  </div>
);
