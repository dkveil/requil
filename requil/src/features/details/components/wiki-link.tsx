import { useMemo } from 'react';

import { useProjectIndex } from '@entities/project';

import { useLinkPreview } from '../hooks/use-link-preview';
import { buildLinkPreview } from '../model/link-preview';
import type { WikiSegment } from '../model/wiki-segments';
import { LinkPreview } from './link-preview';
import '../markdown.css';

type WikiLinkProps = { segment: Exclude<WikiSegment, { type: 'text' }>; brokenTitle: string; onOpen: (kind: string, id: string) => void };

export const WikiLink = ({ segment, brokenTitle, onOpen }: WikiLinkProps) => {
  const index = useProjectIndex();
  const { anchor, show, hide } = useLinkPreview();
  const address = segment.type === 'link' ? segment.target : null;
  const preview = useMemo(() => (anchor && index && address ? buildLinkPreview(index, address) : null), [anchor, index, address]);
  if (segment.type === 'foreign') {
    return (
      <span className="bp-wikilink-foreign" title={`reference to project “${segment.alias}”: ${segment.target}`}>
        {segment.text.startsWith(`${segment.alias}:`) ? segment.text : `${segment.text} (${segment.alias})`}
      </span>
    );
  }
  if (segment.type === 'broken') {
    return (
      <span className="bp-wikilink-broken" title={`${segment.target}: ${brokenTitle}`}>
        {segment.text}
      </span>
    );
  }
  return (
    <>
      <button
        type="button"
        className="bp-wikilink"
        data-target={segment.target}
        title={segment.item ? `item ${segment.item} in ${segment.kind}/${segment.id}` : undefined}
        onPointerEnter={(event) => show(event.currentTarget)}
        onPointerLeave={hide}
        onFocus={(event) => show(event.currentTarget)}
        onBlur={hide}
        onClick={() => {
          hide();
          onOpen(segment.kind, segment.id);
        }}
      >
        {segment.text}
      </button>
      {anchor && preview && <LinkPreview anchor={anchor} preview={preview} />}
    </>
  );
};
