import type { TemplateScope } from '@core/template';
import type { DocCardsBlock } from '@core/views';
import type { DocRuntime } from '../model/doc-runtime';
import { applyFilter } from '../model/filter-items';
import { DocCard } from './doc-card';

type CardsBlockProps = { block: DocCardsBlock; scope: TemplateScope; runtime: DocRuntime };

export const CardsBlock = ({ block, scope, runtime }: CardsBlockProps) =>
  applyFilter(runtime, runtime.items(scope, block.items), block.filter).map((item) => (
    <DocCard key={item.entity?.id ?? JSON.stringify(item.value)} block={block} scope={item} runtime={runtime} />
  ));
