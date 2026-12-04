import type { DetailsListItem as DetailsListItemModel } from '../model/details-model.types';
import { type DetailsActions, DetailsLink } from './details-link';
import { MarkdownText } from './markdown-text';

type DetailsListItemProps = { item: DetailsListItemModel; actions: DetailsActions };

export const DetailsListItem = ({ item, actions }: DetailsListItemProps) => {
  const wiki = (text: string) => <MarkdownText text={text} brokenTitle={actions.brokenLinkTitle} onOpen={actions.onOpenEntity} />;
  if (item.type === 'text') return <li>{wiki(item.text)}</li>;
  if (item.type === 'pair') {
    return (
      <li>
        <b>{item.bold}</b>
        {wiki(item.text)}
      </li>
    );
  }
  if (item.type === 'muted') {
    return (
      <li className="bp-muted">
        {wiki(item.text)}
        <i>{item.label}</i>
      </li>
    );
  }
  return (
    <li>
      <DetailsLink link={item.link} actions={actions} />
    </li>
  );
};
