import { temporaryText } from '../model/temporary-text';
import { useTreeViewContext } from './tree-view-context';

type EndCount = { key: string; label: string; areas: number };

export const TemporaryLegend = () => {
  const { model } = useTreeViewContext();
  const { labels } = model.config;
  const starts = model.everyNode.flatMap((node) => {
    const mark = model.temporaryOf(node);
    return mark?.isStart ? [mark] : [];
  });
  if (!starts.length) return null;
  const ends = new Map<string, EndCount>();
  for (const mark of starts) {
    const key = mark.end ? `${mark.end.conceptId}/${mark.end.stageId}` : '';
    const label = temporaryText(mark, labels);
    const current = ends.get(key);
    ends.set(key, { key, label, areas: (current?.areas ?? 0) + 1 });
  }
  return (
    <>
      <h3>{labels.temporary}</h3>
      <div className="bp-temp-legend" data-bp-temp-legend="">
        <div>
          <span className="bp-temp-swatch" aria-hidden="true" />
          <span>{labels.temporaryLegend}</span>
        </div>
        <ul>
          {[...ends.values()].map((end) => (
            <li key={end.key} data-bp-temp-end={end.key}>
              <span>{end.label}</span>
              <small>{end.areas}</small>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
};
