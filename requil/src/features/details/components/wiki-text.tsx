import { useProjectIndex } from '@entities/project';

import { hasWikilinks, wikiSegments } from '../model/wiki-segments';
import '../details-relations.css';

type WikiTextProps = { text: string; brokenTitle?: string; onOpen: (kind: string, id: string) => void };

const DEFAULT_BROKEN_TITLE = 'no such entity';

export const WikiText = ({ text, brokenTitle = DEFAULT_BROKEN_TITLE, onOpen }: WikiTextProps) => {
  const index = useProjectIndex();
  if (!hasWikilinks(text)) return <>{text}</>;
  return (
    <>
      {wikiSegments(index, text).map((segment, position) => {
        if (segment.type === 'text') return <span key={position}>{segment.text}</span>;
        if (segment.type === 'link') {
          return (
            <button
              key={position}
              type="button"
              className="bp-wikilink"
              data-target={segment.target}
              title={segment.item ? `item ${segment.item} in ${segment.kind}/${segment.id}` : undefined}
              onClick={() => onOpen(segment.kind, segment.id)}
            >
              {segment.text}
            </button>
          );
        }
        if (segment.type === 'foreign') {
          return (
            <span key={position} className="bp-wikilink-foreign" title={`reference to project “${segment.alias}”: ${segment.target}`}>
              {segment.text.startsWith(`${segment.alias}:`) ? segment.text : `${segment.text} (${segment.alias})`}
            </span>
          );
        }
        return (
          <span key={position} className="bp-wikilink-broken" title={`${segment.target}: ${brokenTitle}`}>
            {segment.text}
          </span>
        );
      })}
    </>
  );
};
