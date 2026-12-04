import { bpClassName } from '../model/bp-class-name';
import type { DetailsBlock as DetailsBlockModel } from '../model/details-model.types';
import { type DetailsActions, DetailsLink } from './details-link';
import { DetailsListItem } from './details-list-item';
import { RelationsBlock } from './relations-block';
import { isMultiline } from '../model/markdown-model';
import { MarkdownText } from './markdown-text';

type DetailsBlockProps = { block: DetailsBlockModel; actions: DetailsActions };

export const DetailsBlock = ({ block, actions }: DetailsBlockProps) => {
  if (block.type === 'heading') return <h3>{block.link ? <DetailsLink link={block.link} actions={actions} /> : block.text}</h3>;
  if (block.type === 'paragraph') {
    const Tag = isMultiline(block.text) ? 'div' : block.tag;
    return (
      <Tag className={bpClassName(block.className)}>
        <MarkdownText text={block.text} brokenTitle={actions.brokenLinkTitle} onOpen={actions.onOpenEntity} />
      </Tag>
    );
  }
  if (block.type === 'list') {
    return (
      <ul className={bpClassName(block.className)}>
        {block.items.map((item, index) => (
          <DetailsListItem key={index} item={item} actions={actions} />
        ))}
      </ul>
    );
  }
  if (block.type === 'card') {
    return (
      <div className={bpClassName(block.className)}>
        {block.blocks.map((child, index) => (
          <DetailsBlock key={index} block={child} actions={actions} />
        ))}
      </div>
    );
  }
  if (block.type === 'relations') return <RelationsBlock title={block.title} sections={block.sections} actions={actions} />;
  return (
    <>
      {block.links.map((link, index) => (
        <DetailsLink key={index} link={link} actions={actions} />
      ))}
    </>
  );
};
