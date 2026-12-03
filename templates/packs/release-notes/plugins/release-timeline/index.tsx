import type { BlueprintPlugin } from '@core/model';
import { ReleaseTimeline } from './release-timeline';
import { rules } from './rules';
import './release-timeline.css';

export const plugin = {
  id: 'release-timeline',
  views: { 'release-timeline': ReleaseTimeline },
  rules,
} satisfies BlueprintPlugin;
