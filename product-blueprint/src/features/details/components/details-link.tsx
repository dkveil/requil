import { bpClassName } from '../model/bp-class-name';
import type { DetailsGo, DetailsLink as DetailsLinkModel } from '../model/details-model.types';

export type DetailsActions = {
  onShowDetails: (key: string) => void;
  onGo: (go: DetailsGo) => void;
  onOpenEntity: (kind: string, id: string) => void;
  brokenLinkTitle: string;
};

type DetailsLinkProps = { link: DetailsLinkModel; actions: DetailsActions };

const linkAttributes = (link: DetailsLinkModel): Record<string, string> => {
  if (link.go) return { [link.go.attribute]: link.go.value };
  return link.details != null ? { 'data-details': link.details } : {};
};

export const DetailsLink = ({ link, actions }: DetailsLinkProps) => {
  const handleClick = () => {
    if (link.go) actions.onGo(link.go);
    else if (link.details != null) actions.onShowDetails(link.details);
  };
  return (
    <button className={bpClassName(link.className)} {...linkAttributes(link)} onClick={handleClick}>
      {link.text}
      {link.label && <i>{link.label}</i>}
    </button>
  );
};
