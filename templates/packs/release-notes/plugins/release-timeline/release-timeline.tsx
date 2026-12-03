import type { Entity, ViewProps } from '@core/model';

const DEFAULT_KIND = 'release';
const DEFAULT_DATE_FIELD = 'date';
const DEFAULT_EMPTY = 'No releases yet.';
const NO_DATE = 'No date';

const textOf = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? String(value) : '');

const listOf = (value: unknown) => (Array.isArray(value) ? value.map(textOf).filter(Boolean) : []);

const newestFirst = (field: string) => (left: Entity, right: Entity) => {
  const leftDate = textOf(left.data[field]);
  const rightDate = textOf(right.data[field]);
  if (!leftDate || !rightDate) return Number(Boolean(leftDate)) - Number(Boolean(rightDate));
  return rightDate.localeCompare(leftDate);
};

export const ReleaseTimeline = ({ view, context }: ViewProps) => {
  const kind = textOf(view.kind) || DEFAULT_KIND;
  const field = textOf(view.dateField) || DEFAULT_DATE_FIELD;
  const releases = [...context.engine.effective(context.switchState, kind)].sort(newestFirst(field));
  return (
    <section className="release-timeline">
      <h1>{view.name}</h1>
      {releases.length ? (
        <ol>
          {releases.map((release) => {
            const date = textOf(release.data[field]);
            const version = textOf(release.data.version);
            const summary = textOf(release.data.summary);
            const highlights = listOf(release.data.highlights);
            return (
              <li key={release.id} data-release={release.id} data-undated={!date || null}>
                <time dateTime={date || undefined}>{date || NO_DATE}</time>
                <button type="button" onClick={() => context.showDetails({ kind, id: release.id })}>
                  <b>{textOf(release.data.name) || release.id}</b>
                  {version ? <span>{version}</span> : null}
                </button>
                {summary ? <p>{summary}</p> : null}
                {highlights.length ? (
                  <ul>
                    {highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="release-timeline-empty">{textOf(view.empty) || DEFAULT_EMPTY}</p>
      )}
    </section>
  );
};
