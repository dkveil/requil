import type { CSSProperties } from 'react';
import type { MapPanelLabels } from '@core/views';
import { Icon } from '@shared/components';
import type { StageMeta } from '../model/stage-meta';

type StageMetaLineProps = { meta: StageMeta; labels: MapPanelLabels };

export const StageMetaLine = ({ meta, labels }: StageMetaLineProps) => (
  <>
    <span className="bp-stage-meta">
      <span className="bp-stage-on" title={meta.onHint}>
        {labels.on} <b>{meta.on}</b>
      </span>
      {meta.built != null && meta.isDone ? (
        <span className="bp-stage-built" data-bp-done="" title={meta.builtHint}>
          <Icon name="check" size={11} />
          {labels.done}
        </span>
      ) : null}
      {meta.built != null && !meta.isDone ? (
        <span className="bp-stage-built" title={meta.builtHint}>
          {labels.built} <b>{meta.built}</b>
        </span>
      ) : null}
    </span>
    {meta.built != null && !meta.isDone ? (
      <span className="bp-stage-progress" aria-hidden="true" style={{ '--bp-share': `${meta.builtShare}%` } as CSSProperties} />
    ) : null}
  </>
);
