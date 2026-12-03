import type { TemplateScope } from '@core/template';
import type { DocBlock } from '@core/views';
import type { DocRuntime } from '../model/doc-runtime';
import { toDomClass } from '../model/dom-names';
import { CardsBlock } from './cards-block';
import { ChipsBlock } from './chips-block';
import { DocList } from './doc-list';
import { DocTable } from './doc-table';
import { FiltersBlock } from './filters-block';
import { HeadingBlock } from './heading-block';
import { StepsBlock } from './steps-block';

type DocBlockViewProps = { block: DocBlock; scope: TemplateScope; runtime: DocRuntime };

export const DocBlockView = ({ block, scope, runtime }: DocBlockViewProps) => {
  switch (block.type) {
    case 'section':
      if (block.when && !runtime.isFilled(scope, block.when)) return null;
      return (
        <section className={toDomClass(block.className)}>
          <h2>{runtime.text(block.title, scope)}</h2>
          {block.blocks.map((child, index) => (
            <DocBlockView key={index} block={child} scope={scope} runtime={runtime} />
          ))}
        </section>
      );
    case 'heading':
      return <HeadingBlock level={block.level} text={runtime.text(block.text, scope)} />;
    case 'paragraph':
      return <p className={toDomClass(block.className)}>{runtime.text(block.text, scope)}</p>;
    case 'chips':
      return <ChipsBlock block={block} scope={scope} runtime={runtime} />;
    case 'steps':
      return <StepsBlock block={block} scope={scope} runtime={runtime} />;
    case 'filters':
      return <FiltersBlock block={block} scope={scope} runtime={runtime} />;
    case 'cards':
      return <CardsBlock block={block} scope={scope} runtime={runtime} />;
    case 'table':
      return <DocTable table={block} scope={scope} runtime={runtime} />;
    case 'list':
      return <DocList list={block} scope={scope} runtime={runtime} />;
  }
};
