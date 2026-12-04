import { useProjectIndex } from '@entities/project';

import { hasWikilinks, wikiSegments } from '../model/wiki-segments';
import { WikiLink } from './wiki-link';
import '../details-relations.css';

type WikiTextProps = { text: string; brokenTitle?: string; onOpen: (kind: string, id: string) => void };

export const DEFAULT_BROKEN_TITLE = 'no such entity';

export const WikiText = ({ text, brokenTitle = DEFAULT_BROKEN_TITLE, onOpen }: WikiTextProps) => {
  const index = useProjectIndex();
  if (!hasWikilinks(text)) return <>{text}</>;
  return (
    <>
      {wikiSegments(index, text).map((segment, position) =>
        segment.type === 'text' ? <span key={position}>{segment.text}</span> : <WikiLink key={position} segment={segment} brokenTitle={brokenTitle} onOpen={onOpen} />,
      )}
    </>
  );
};
