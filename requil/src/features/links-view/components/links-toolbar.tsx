import type { LinksLabels } from '@core/views';
import { Segments, type SegmentOption } from '@shared/components';
import type { DepthChoice } from '../model/visible-nodes';

type LinksToolbarProps = {
  labels: LinksLabels;
  search: string;
  matchCount: number;
  depth: DepthChoice;
  hasSelection: boolean;
  pinCount: number;
  onSearch: (search: string) => void;
  onDepth: (depth: DepthChoice) => void;
  onUnpinAll: () => void;
};

export const LinksToolbar = ({ labels, search, matchCount, depth, hasSelection, pinCount, onSearch, onDepth, onUnpinAll }: LinksToolbarProps) => {
  const depthOptions: SegmentOption<DepthChoice>[] = [
    { value: '1', label: '1' },
    { value: '2', label: '2' },
    { value: 'all', label: labels.all },
  ];
  return (
    <div className="bp-lg-tools">
      <input
        className="bp-list-search bp-lg-search"
        type="search"
        value={search}
        placeholder={labels.search}
        aria-label={labels.search}
        onChange={(event) => onSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onSearch('');
        }}
      />
      {!!search.trim() && <small className="bp-lg-matches">{matchCount}</small>}
      {hasSelection && (
        <div className="bp-lg-depth" title={labels.depth}>
          <Segments label={labels.depth} value={depth} options={depthOptions} className="bp-lg-segments" onChange={onDepth} />
        </div>
      )}
      {pinCount > 0 && (
        <button type="button" className="bp-lg-unpin" onClick={onUnpinAll}>
          {labels.unpinAll}
        </button>
      )}
    </div>
  );
};
